"""Replay the table DDL of supabase/migrations/ into an in-memory schema (standard library only).

Covers what the seed checker needs: CREATE TABLE, ALTER TABLE (add/drop/rename column, add/drop
constraint, NOT NULL, default), CREATE/DROP INDEX and the two DO blocks that drop constraints by
pattern. Triggers, functions, grants and row-level security are not modelled. An unknown ALTER TABLE
action raises, so a new kind of migration cannot pass unnoticed.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MIGRATIONS = ROOT / "supabase" / "migrations"

TOKEN = re.compile(
    r"--[^\n]*|/\*.*?\*/"
    r"|(?P<str>'(?:[^']|'')*')"
    r"|(?P<dollar>(?P<tag>\$[A-Za-z_]*\$).*?(?P=tag))"
    r"|(?P<punct>[(),;])",
    re.S,
)


@dataclass
class Column:
    type: str
    notnull: bool = False
    default: str | None = None


@dataclass
class Unique:
    name: str
    columns: list[str]  # column names or SQL expressions
    where: str | None = None
    primary: bool = False
    nulls_equal: bool = False
    index: bool = False


@dataclass
class ForeignKey:
    name: str
    columns: list[str]
    target: str
    target_columns: list[str]
    options: str = ""


@dataclass
class Table:
    name: str
    columns: dict[str, Column] = field(default_factory=dict)
    uniques: list[Unique] = field(default_factory=list)
    fks: list[ForeignKey] = field(default_factory=list)
    checks: dict[str, str] = field(default_factory=dict)

    @property
    def primary_key(self) -> list[str]:
        return next((u.columns for u in self.uniques if u.primary), [])

    def used_names(self) -> set[str]:
        return {u.name for u in self.uniques} | {f.name for f in self.fks} | set(self.checks)


def statements(sql: str) -> list[str]:
    """Split a migration into statements, dropping comments."""
    out, buffer, position, depth = [], [], 0, 0
    for match in TOKEN.finditer(sql):
        buffer.append(sql[position:match.start()])
        position = match.end()
        text = match.group(0)
        if match.group("punct"):
            depth += {"(": 1, ")": -1}.get(text, 0)
            if text == ";" and depth == 0:
                out.append("".join(buffer).strip())
                buffer = []
                continue
        elif not (match.group("str") or match.group("dollar")):
            text = " "  # comment
        buffer.append(text)
    buffer.append(sql[position:])
    out.append("".join(buffer).strip())
    return [statement for statement in out if statement]


def split_commas(text: str) -> list[str]:
    parts, depth, start = [], 0, 0
    for match in TOKEN.finditer(text):
        punct = match.group("punct")
        if punct == "(":
            depth += 1
        elif punct == ")":
            depth -= 1
        elif punct == "," and depth == 0:
            parts.append(text[start:match.start()])
            start = match.end()
    parts.append(text[start:])
    return [part.strip() for part in parts if part.strip()]


def parenthesised(text: str, at: int) -> tuple[str, int]:
    """Return the content of the parenthesis opening at text[at] and the index after it."""
    depth = 0
    for match in TOKEN.finditer(text, at):
        if match.group("punct") == "(":
            depth += 1
        elif match.group("punct") == ")":
            depth -= 1
            if depth == 0:
                return text[at + 1 : match.start()], match.end()
    raise ValueError(f"unbalanced parenthesis: {text[at:at + 80]}")


def names(text: str) -> list[str]:
    return [part.strip().strip('"') for part in split_commas(text)]


def bare(table: str) -> str:
    table = table.replace('"', "")
    return table[len("app_private.") :] if table.startswith("app_private.") else table


def auto_name(table: Table, parts: list[str], suffix: str) -> str:
    """PostgreSQL's default constraint name, so that later DROP CONSTRAINT finds it."""
    base = "_".join([table.name, *parts, suffix])[:63]
    name, number = base, 0
    while name in table.used_names():
        number += 1
        name = f"{base}{number}"
    return name


CONSTRAINT_WORDS = re.compile(r"\b(not\s+null|null|primary\s+key|unique|references|check|default|generated|constraint|collate)\b", re.I)


def next_keyword(text: str, start: int) -> int:
    """Index of the next column-constraint keyword at parenthesis depth 0 and outside strings."""
    masked = list(text)
    for match in TOKEN.finditer(text):
        if match.group("str"):
            masked[match.start() : match.end()] = "x" * (match.end() - match.start())
    masked_text = "".join(masked)
    for found in CONSTRAINT_WORDS.finditer(masked_text, start):
        before = masked_text[: found.start()]
        if before.count("(") != before.count(")"):
            continue
        if re.search(r"\b(is|is\s+not|set)\s*$", before, re.I):  # "is null", "set null"
            continue
        return found.start()
    return len(text)


def references(text: str) -> tuple[str, list[str], str, int]:
    """Parse 'references schema.table(cols) options'; return target, columns, options, end."""
    match = re.match(r"references\s+([\w.\"]+)", text, re.I)
    target, end = bare(match.group(1)), match.end()
    columns: list[str] = []
    if opening := re.match(r"\s*\(", text[end:]):
        inner, end = parenthesised(text, end + opening.end() - 1)
        columns = names(inner)
    options = re.match(
        r"(\s+(on\s+(delete|update)\s+(cascade|restrict|set\s+null|set\s+default|no\s+action)"
        r"|not\s+deferrable|deferrable|initially\s+(deferred|immediate)|match\s+\w+))*",
        text[end:],
        re.I,
    )
    return target, columns, " ".join(options.group(0).split()), end + options.end()


def add_check(table: Table, name: str | None, expression: str) -> None:
    """PostgreSQL names a CHECK after its column only when the expression mentions exactly one."""
    words = set(re.findall(r"[a-z_]\w*", re.sub(r"'[^']*'", "", expression.lower())))
    mentioned = [column for column in table.columns if column in words]
    table.checks[name or auto_name(table, mentioned if len(mentioned) == 1 else [], "check")] = expression.strip()


def table_constraint(table: Table, item: str) -> None:
    name = None
    named = re.match(r"constraint\s+([\w\"]+)\s+", item, re.I)
    if named:
        name, item = named.group(1).strip('"'), item[named.end() :].strip()
    kind = item.split("(")[0].strip().lower()
    if kind.startswith("check"):
        expression, _ = parenthesised(item, item.index("("))
        add_check(table, name, expression)
    elif kind.startswith("primary key") or kind.startswith("unique"):
        inner, _ = parenthesised(item, item.index("("))
        columns = names(inner)
        primary = kind.startswith("primary")
        if primary:
            for column in columns:
                table.columns[column].notnull = True
        table.uniques.append(
            Unique(name or auto_name(table, [] if primary else columns, "pkey" if primary else "key"), columns,
                   primary=primary, nulls_equal="nulls not distinct" in kind)
        )
    elif kind.startswith("foreign key"):
        inner, end = parenthesised(item, item.index("("))
        columns = names(inner)
        target, target_columns, options, _ = references(item[end:].strip())
        table.fks.append(ForeignKey(name or auto_name(table, columns, "fkey"), columns, target, target_columns, options))
    else:
        raise ValueError(f"{table.name}: unsupported table constraint: {item[:80]}")


def add_column(table: Table, item: str) -> None:
    match = re.match(r"(\"?\w+\"?)\s+", item)
    column_name = match.group(1).strip('"')
    rest = item[match.end() :]
    end = next_keyword(rest, 0)
    column = Column(rest[:end].strip().lower())
    table.columns[column_name] = column
    rest = rest[end:].strip()
    while rest:
        word = CONSTRAINT_WORDS.match(rest).group(1).lower().split()
        name = None
        if word == ["constraint"]:
            named = re.match(r"constraint\s+(\w+)\s+", rest, re.I)
            name, rest = named.group(1), rest[named.end() :]
            continue
        if word == ["not", "null"]:
            column.notnull, rest = True, rest[re.match(r"not\s+null", rest, re.I).end() :]
        elif word == ["null"]:
            rest = rest[4:]
        elif word == ["default"]:
            body = rest[len("default") :].lstrip()
            stop = next_keyword(body, 1)
            column.default, rest = body[:stop].strip(), body[stop:]
        elif word == ["primary", "key"]:
            column.notnull = True
            table.uniques.append(Unique(name or auto_name(table, [], "pkey"), [column_name], primary=True))
            rest = rest[re.match(r"primary\s+key", rest, re.I).end() :]
        elif word == ["unique"]:
            table.uniques.append(Unique(name or auto_name(table, [column_name], "key"), [column_name]))
            rest = rest[6:]
        elif word == ["check"]:
            expression, used = parenthesised(rest, rest.index("("))
            add_check(table, name, expression)
            rest = rest[used:]
        elif word == ["references"]:
            target, target_columns, options, used = references(rest)
            table.fks.append(ForeignKey(name or auto_name(table, [column_name], "fkey"), [column_name], target, target_columns, options))
            rest = rest[used:]
        elif word == ["collate"]:
            rest = rest[re.match(r"collate\s+\S+", rest, re.I).end() :]
        elif word == ["generated"]:
            raise ValueError(f"{table.name}.{column_name}: generated columns are not supported")
        rest = rest.strip()


def drop_constraint(table: Table, name: str, if_exists: bool) -> None:
    if name not in table.used_names():
        if if_exists:
            return
        raise ValueError(f"{table.name}: drop of unknown constraint {name}; has {sorted(table.used_names())}")
    table.checks.pop(name, None)
    table.uniques = [u for u in table.uniques if u.name != name]
    table.fks = [f for f in table.fks if f.name != name]


def alter_table(table: Table, action: str) -> None:
    low = " ".join(action.lower().split())
    if re.match(r"(enable|disable|force|no force|owner to)\b", low):
        return
    if match := re.match(r"add column (if not exists )?", action, re.I):
        rest = action[match.end() :].strip()
        if not (match.group(1) and rest.split()[0] in table.columns):
            add_column(table, rest)
    elif re.match(r"add (constraint|check|primary|unique|foreign)\b", low):
        table_constraint(table, action[3:].strip())
    elif match := re.match(r"drop constraint (if exists )?(\w+)", low):
        drop_constraint(table, match.group(2), bool(match.group(1)))
    elif match := re.match(r"drop column (if exists )?(\w+)", low):
        column = match.group(2)
        del table.columns[column]
        table.uniques = [u for u in table.uniques if column not in u.columns]
        table.fks = [f for f in table.fks if column not in f.columns]
        table.checks = {k: v for k, v in table.checks.items() if not re.search(rf"\b{column}\b", v)}
    elif match := re.match(r"alter column (\w+) (.*)", " ".join(action.split()), re.I):
        column, change = table.columns[match.group(1)], match.group(2)
        lowered = change.lower()
        if lowered == "set not null":
            column.notnull = True
        elif lowered == "drop not null":
            column.notnull = False
        elif lowered.startswith("set default "):
            column.default = change[12:]
        elif lowered == "drop default":
            column.default = None
        else:
            raise ValueError(f"{table.name}: unsupported alter column: {change}")
    else:
        raise ValueError(f"{table.name}: unsupported ALTER TABLE action: {action[:100]}")


def apply(tables: dict[str, Table], statement: str) -> None:
    low = " ".join(statement.lower().split())
    if match := re.match(r"create table (if not exists )?(app_private\.\w+)\s*", statement, re.I):
        name = bare(match.group(2))
        if name in tables:
            if match.group(1):
                return
            raise ValueError(f"table created twice: {name}")
        table = tables[name] = Table(name)
        body, _ = parenthesised(statement, statement.index("("))
        for item in split_commas(body):
            if re.match(r"(constraint|check|primary key|unique|foreign key)\b\s*(\(|\w)", item, re.I):
                table_constraint(table, item)
            else:
                add_column(table, item)
    elif match := re.match(r"alter table\s+(if exists\s+)?(only\s+)?(app_private\.\w+)\s+", statement, re.I):
        for action in split_commas(statement[match.end() :]):
            alter_table(tables[bare(match.group(3))], action)
    elif match := re.match(r"create unique index\s+(if not exists\s+)?(\w+)\s+on\s+(app_private\.\w+)\s*(using \w+\s*)?", statement, re.I):
        table = tables[bare(match.group(3))]
        inner, end = parenthesised(statement, match.end())
        tail = statement[end:].strip()
        where = re.search(r"\bwhere\b(.*)$", tail, re.I | re.S)
        table.uniques.append(
            Unique(match.group(2), split_commas(inner), where=where.group(1).strip() if where else None,
                   nulls_equal="nulls not distinct" in tail.lower(), index=True)
        )
    elif low.startswith("drop index"):
        for name in re.findall(r"app_private\.(\w+)", low):
            for table in tables.values():
                table.uniques = [u for u in table.uniques if u.name != name]
    elif low.startswith("drop table") and "app_private." in low:
        raise ValueError(f"DROP TABLE is not supported: {statement[:100]}")
    elif low.startswith("do "):
        do_block(tables, statement)


def do_block(tables: dict[str, Table], statement: str) -> None:
    """Constraint drops written as PL/pgSQL lookups in pg_constraint."""
    if not re.search(r"alter table[^']*drop constraint", statement, re.I):
        if re.search(r"(alter table(?![^']*row level security)|create table|create unique index)\s+app_private", statement, re.I):
            raise ValueError(f"unsupported schema change inside a DO block: {statement[:200]}")
        return
    lookups = re.findall(
        r"conrelid\s*=\s*'app_private\.(\w+)'::regclass\s+and\s+contype\s*=\s*'([uc])'\s+"
        r"and\s+pg_get_constraintdef\(oid\)\s+(?:like\s+'%(.*?)%'|~\s+'(.*?)')",
        statement,
        re.I,
    )
    if not lookups:
        raise ValueError(f"unsupported constraint drop inside a DO block: {statement[:200]}")
    for name, kind, like, regex in lookups:
        table, pattern = tables[name], like or regex
        if kind == "c":
            table.checks = {k: v for k, v in table.checks.items() if pattern not in v}
        else:
            table.uniques = [u for u in table.uniques if f"({', '.join(u.columns)})" != pattern]


def migration_files() -> list[Path]:
    return sorted(MIGRATIONS.glob("*.sql"))


def replay() -> dict[str, Table]:
    tables: dict[str, Table] = {}
    for path in migration_files():
        for statement in statements(path.read_text(encoding="utf-8")):
            try:
                apply(tables, statement)
            except Exception as error:
                raise ValueError(f"{path.name}: {error}") from error
    for table in tables.values():
        for key in table.fks:
            if not key.target_columns:
                key.target_columns = tables[key.target].primary_key
    return tables


def helper_functions() -> list[str]:
    """The app_private functions that CHECK constraints call, in the order that recreates them."""
    wanted = re.compile(r"(create (or replace )?function|alter function) app_private\.(canonical_staff_roles|system_config_valid)\b", re.I)
    return [
        statement
        for path in migration_files()
        for statement in statements(path.read_text(encoding="utf-8"))
        if wanted.match(statement)
    ]


def render_sql(tables: dict[str, Table]) -> str:
    """The current tables as one readable script for an empty database: tables first, then foreign keys."""

    def constraint(name: str, body: str) -> str:
        return f"  constraint {name} {body}"

    out = [
        "-- Generated by `uv run data/tools/check_data_package.py --write-schema` from supabase/migrations/.",
        "-- Do not edit. Tables, keys and CHECK constraints only: no triggers, row-level security, roles,",
        "-- non-unique indexes or application functions, and no foreign keys to Supabase's auth schema.",
        "",
        "create schema app_private;",
        "",
    ]
    out += [statement + ";" for statement in helper_functions()]
    for name in sorted(tables):
        table = tables[name]
        lines = []
        for column, spec in table.columns.items():
            default = f" default {spec.default}" if spec.default is not None else ""
            lines.append(f"  {column} {spec.type}{' not null' if spec.notnull else ''}{default}")
        for unique in table.uniques:
            if not unique.index:
                kind = "primary key" if unique.primary else "unique nulls not distinct" if unique.nulls_equal else "unique"
                lines.append(constraint(unique.name, f"{kind} ({', '.join(unique.columns)})"))
        lines += [constraint(check, f"check ({' '.join(body.split())})") for check, body in table.checks.items()]
        out += ["", f"create table app_private.{name} (", ",\n".join(lines), ");"]
        for unique in table.uniques:
            if unique.index:
                where = f" where {' '.join(unique.where.split())}" if unique.where else ""
                nulls = " nulls not distinct" if unique.nulls_equal else ""
                out.append(f"create unique index {unique.name} on app_private.{name} ({', '.join(unique.columns)}){nulls}{where};")
    out.append("")
    for name in sorted(tables):
        for key in tables[name].fks:
            if key.target.startswith("auth."):
                continue
            options = f" {key.options}" if key.options else ""
            out.append(
                f"alter table app_private.{name} add constraint {key.name} foreign key ({', '.join(key.columns)}) "
                f"references app_private.{key.target} ({', '.join(key.target_columns)}){options};"
            )
    return "\n".join(out) + "\n"
