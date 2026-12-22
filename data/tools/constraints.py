"""Check seed rows against the replayed schema: types, NOT NULL, CHECK, unique keys and foreign keys.

CHECK and index expressions are evaluated by a small interpreter for the SQL subset used in
supabase/migrations/, with PostgreSQL's three-valued logic (a CHECK fails only on FALSE).
An expression outside that subset raises instead of passing. Triggers are not evaluated.
"""

from __future__ import annotations

import json
import re
import uuid
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from functools import lru_cache

from schema_model import Table

LEXEME = re.compile(
    r"\s*(?:(?P<str>'(?:[^']|'')*')|(?P<num>\d+(?:\.\d+)?)|(?P<name>[A-Za-z_][\w.]*)"
    r"|(?P<op>->>|->|::|<>|!=|<=|>=|<@|@>|\?&|\[\]|[-+*=<>~(),\[\]]))"
)
TEXT_TYPES = ("text", "uuid")


def lex(text: str) -> list[tuple[str, str]]:
    tokens, position = [], 0
    text = text.strip()
    while position < len(text):
        match = LEXEME.match(text, position)
        if not match:
            raise ValueError(f"cannot read SQL: {text[position:position + 40]!r}")
        kind = match.lastgroup
        value = match.group(kind)
        tokens.append((kind, value.lower() if kind == "name" else value))
        position = match.end()
    return tokens


class Parser:
    """Recursive descent over tokens; produces a function of the row."""

    def __init__(self, text: str):
        self.text, self.tokens, self.at = text, lex(text), 0

    def peek(self, offset: int = 0) -> str:
        return self.tokens[self.at + offset][1] if self.at + offset < len(self.tokens) else ""

    def take(self, expected: str | None = None) -> str:
        value = self.peek()
        if expected is not None and value != expected:
            raise ValueError(f"expected {expected!r}, got {value!r} in {self.text!r}")
        self.at += 1
        return value

    def accept(self, *words: str) -> bool:
        if all(self.peek(i) == word for i, word in enumerate(words)):
            self.at += len(words)
            return True
        return False

    def parse(self):
        node = self.disjunction()
        if self.at != len(self.tokens):
            raise ValueError(f"unsupported SQL after {self.peek()!r}: {self.text!r}")
        return node

    def disjunction(self):
        node = self.conjunction()
        while self.accept("or"):
            node = (lambda a, b: lambda row: either(a(row), b(row)))(node, self.conjunction())
        return node

    def conjunction(self):
        node = self.negation()
        while self.accept("and"):
            node = (lambda a, b: lambda row: negate(either(negate(a(row)), negate(b(row)))))(node, self.negation())
        return node

    def negation(self):
        if self.accept("not"):
            node = self.negation()
            return lambda row: negate(node(row))
        return self.predicate()

    def predicate(self):
        left = self.additive()
        while True:
            if self.accept("is"):
                inverted = self.accept("not")
                if self.accept("null"):
                    test = (lambda a: lambda row: a(row) is None)(left)
                elif self.accept("true"):
                    test = (lambda a: lambda row: a(row) is True)(left)
                else:
                    self.take("distinct")
                    self.take("from")
                    test = (lambda a, b: lambda row: a(row) != b(row))(left, self.additive())
                left = (lambda t: lambda row: not t(row))(test) if inverted else test
                continue
            inverted = self.peek() == "not" and self.peek(1) in ("in", "between", "like") and self.accept("not")
            if self.accept("in"):
                self.take("(")
                items = self.list_until(")")
                test = (lambda a, i: lambda row: member(a(row), [n(row) for n in i]))(left, items)
            elif self.accept("between"):
                low = self.additive()
                self.take("and")
                high = self.additive()
                test = (lambda a, lo, hi: lambda row: negate(either(negate(compare(">=", a(row), lo(row))), negate(compare("<=", a(row), hi(row))))))(left, low, high)
            elif self.accept("like"):
                test = (lambda a, b: lambda row: like(a(row), b(row)))(left, self.additive())
            elif self.peek() in ("=", "<>", "!=", "<", "<=", ">", ">="):
                operator = self.take()
                if self.accept("all"):
                    self.take("(")
                    array = self.disjunction()
                    self.take(")")
                    test = (lambda o, a, b: lambda row: all(compare(o, a(row), item) for item in b(row)))(operator, left, array)
                else:
                    test = (lambda o, a, b: lambda row: compare(o, a(row), b(row)))(operator, left, self.additive())
            elif self.peek() in ("~", "<@", "@>", "?&"):
                operator = self.take()
                test = (lambda o, a, b: lambda row: special(o, a(row), b(row)))(operator, left, self.additive())
            else:
                return left
            left = (lambda t: lambda row: negate(t(row)))(test) if inverted else test

    def additive(self):
        node = self.term()
        while self.peek() in ("+", "-"):
            operator = self.take()
            node = (lambda o, a, b: lambda row: arithmetic(o, a(row), b(row)))(operator, node, self.term())
        return node

    def term(self):
        node = self.postfix()
        while self.peek() == "*":
            self.take()
            node = (lambda a, b: lambda row: arithmetic("*", a(row), b(row)))(node, self.postfix())
        return node

    def postfix(self):
        node = self.primary()
        while True:
            if self.accept("::"):
                kind = self.take()
                if self.accept("[]"):
                    kind += "[]"
                node = (lambda a, k: lambda row: cast(a(row), k))(node, kind)
            elif self.peek() in ("->", "->>"):
                operator = self.take()
                node = (lambda o, a, b: lambda row: json_field(o, a(row), b(row)))(operator, node, self.primary())
            elif self.accept("at", "time", "zone"):
                self.primary()  # only Asia/Ho_Chi_Minh is used
                node = (lambda a: lambda row: None if a(row) is None else a(row).astimezone(timezone(timedelta(hours=7))))(node)
            elif self.accept("["):
                index = self.disjunction()
                self.take("]")
                node = (lambda a, i: lambda row: None if a(row) is None else a(row)[i(row) - 1])(node, index)
            else:
                return node

    def list_until(self, closing: str):
        items = []
        while not self.accept(closing):
            items.append(self.disjunction())
            self.accept(",")
        return items

    def primary(self):
        kind, value = self.tokens[self.at]
        self.at += 1
        if kind == "str":
            text = value[1:-1].replace("''", "'")
            return lambda row: text
        if kind == "num":
            number = Decimal(value) if "." in value else int(value)
            return lambda row: number
        if value == "(":
            node = self.disjunction()
            self.take(")")
            return node
        if value == "-":
            node = self.primary()
            return lambda row: -node(row)
        if kind != "name":
            raise ValueError(f"unsupported SQL token {value!r} in {self.text!r}")
        if value in ("true", "false", "null"):
            constant = {"true": True, "false": False, "null": None}[value]
            return lambda row: constant
        if value == "array" and self.accept("["):
            items = self.list_until("]")
            return lambda row: [n(row) for n in items]
        if value == "interval":
            amount, unit = self.take()[1:-1].split()
            delta = timedelta(**{unit.rstrip("s") + "s": int(amount)})
            return lambda row: delta
        if self.accept("("):
            arguments = self.list_until(")")
            name = value.removeprefix("app_private.")
            if name not in FUNCTIONS:
                raise ValueError(f"unsupported SQL function {value}")
            return lambda row: FUNCTIONS[name](*[n(row) for n in arguments])
        return lambda row: row[value]


@lru_cache(maxsize=None)
def compile_sql(expression: str):
    return Parser(expression).parse()


def either(a, b):
    if a is True or b is True:
        return True
    return None if a is None or b is None else False


def negate(a):
    return None if a is None else not a


def compare(operator, a, b):
    if a is None or b is None:
        return None
    return {"=": a == b, "<>": a != b, "!=": a != b}[operator] if operator in ("=", "<>", "!=") else {
        "<": lambda: a < b, "<=": lambda: a <= b, ">": lambda: a > b, ">=": lambda: a >= b}[operator]()


def member(value, items):
    return None if value is None else value in items


def like(value, pattern):
    if value is None:
        return None
    regex = "".join(".*" if c == "%" else "." if c == "_" else re.escape(c) for c in pattern)
    return re.fullmatch(regex, value, re.S) is not None


def special(operator, a, b):
    if a is None or b is None:
        return None
    if operator == "~":
        return re.search(b, a) is not None
    if operator == "<@":
        return all(item in b for item in a)
    if operator == "@>":
        return all(item in a for item in b)
    return all(key in a for key in b)  # ?&


def arithmetic(operator, a, b):
    if a is None or b is None:
        return None
    if isinstance(a, date) and not isinstance(a, datetime) and isinstance(b, int):
        b = timedelta(days=b)
    return a + b if operator == "+" else a - b if operator == "-" else a * b


def cast(value, kind):
    if value is None or kind in ("text[]",):
        return value
    if kind == "text":
        return value if isinstance(value, str) else as_json(value)
    if kind == "numeric":
        return Decimal(str(value))
    if kind == "date":
        return value.date() if isinstance(value, datetime) else value
    if kind == "jsonb":
        return json.loads(value)
    raise ValueError(f"unsupported cast ::{kind}")


def as_json(value) -> str:
    return json.dumps(value, ensure_ascii=False, sort_keys=True)


def json_field(operator, value, key):
    if not isinstance(value, dict) or key not in value:
        return None
    found = value[key]
    if operator == "->" or found is None:
        return found
    return found if isinstance(found, str) else as_json(found)


def jsonb_typeof(value):
    if value is None:
        return None
    for kind, name in ((bool, "boolean"), ((int, float, Decimal), "number"), (str, "string"), (list, "array"), (dict, "object")):
        if isinstance(value, kind):
            return name


def strict(function):
    return lambda *args: None if any(a is None for a in args) else function(*args)


def system_config_valid(values) -> bool:
    """Python form of app_private.system_config_valid (the SQL function behind the CHECK)."""
    base = {"company_address", "company_phone", "design_service_fee_vnd"}
    email = values.get("company_email") if isinstance(values, dict) else None
    if email is not None and not (len(email) <= 254 and re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email)):
        return False
    optional = {"shipping_vnd": r"0|[1-9]\d{0,9}", "smtp_secret_reference": r"WEAVELINK_SMTP_REF_[A-Z]\w{0,39}",
                "vnpay_secret_reference": r"WEAVELINK_VNPAY_REF_[A-Z]\w{0,39}"}
    if not isinstance(values, dict) or set(values) - set(optional) - {"company_email"} != base:
        return False
    phone, address = values["company_phone"], values["company_address"]
    return (
        re.fullmatch(r"[1-9]\d{0,9}", str(values["design_service_fee_vnd"])) is not None
        and (phone is None or re.fullmatch(r"\+?\d{8,15}", phone) is not None)
        and (address is None or (1 <= len(address) <= 250 and address == address.strip()))
        and all(re.fullmatch(pattern, str(values[key])) for key, pattern in optional.items() if key in values)
    )


FUNCTIONS = {
    "char_length": strict(len),
    "length": strict(len),
    "lower": strict(str.lower),
    "btrim": strict(lambda value: value.strip(" ")),
    "octet_length": strict(lambda value: len(value.encode())),
    "cardinality": strict(len),
    "jsonb_array_length": strict(len),
    "jsonb_typeof": jsonb_typeof,
    "jsonb_build_object": lambda *a: dict(zip(a[::2], a[1::2])),
    "coalesce": lambda *a: next((v for v in a if v is not None), None),
    "nullif": lambda a, b: None if a == b else a,
    "num_nonnulls": lambda *a: sum(v is not None for v in a),
    "canonical_staff_roles": strict(lambda roles: sorted(set(roles))),
    "system_config_valid": system_config_valid,
}


def convert(kind: str, nullable: bool, text: str):
    """CSV text to a Python value. An empty field is NULL, except in NOT NULL text columns (empty string)."""
    if text == "":
        return "" if kind == "text" and not nullable else None
    if kind.endswith("[]"):
        if not (text.startswith("{") and text.endswith("}")):
            raise ValueError("not an array literal")
        element = kind[:-2]
        return [convert(element, True, part) for part in text[1:-1].split(",") if part]
    if kind == "uuid":
        return str(uuid.UUID(text))
    if kind in ("integer", "bigint", "smallint"):
        number = int(text)
        bits = {"smallint": 15, "integer": 31, "bigint": 63}[kind]
        if not -(2**bits) <= number < 2**bits:
            raise ValueError("out of range")
        return number
    if kind.startswith("numeric"):
        return Decimal(text)
    if kind == "boolean":
        return {"true": True, "false": False}[text]
    if kind == "timestamptz":
        return datetime.fromisoformat(text.replace("Z", "+00:00"))
    if kind == "date":
        return date.fromisoformat(text)
    if kind == "jsonb":
        return json.loads(text)
    if kind == "text":
        return text
    raise ValueError(f"unsupported column type {kind}")


def hashable(value):
    return as_json(value) if isinstance(value, (list, dict)) else value


def check_rows(schema: dict[str, Table], data: dict[str, list[dict[str, str]]]) -> list[str]:
    """Return every violation in the CSV-shaped data (table name -> rows of strings)."""
    errors: list[str] = []
    typed: dict[str, list[dict]] = {}
    for name, rows in data.items():
        if name not in schema:
            errors.append(f"{name}: no such table in supabase/migrations/")
            continue
        table = schema[name]
        typed[name] = []
        for number, row in enumerate(rows, 2):
            where = f"{name} line {number}"
            if set(row) != set(table.columns):
                errors.append(f"{where}: columns differ from the schema: {sorted(set(row) ^ set(table.columns))}")
                continue
            values = {}
            for column, spec in table.columns.items():
                try:
                    values[column] = convert(spec.type, not spec.notnull, row[column])
                except (ValueError, KeyError) as error:
                    errors.append(f"{where}: {column} is not a valid {spec.type}: {row[column]!r} ({error})")
                    values[column] = None
                    continue
                if values[column] is None and spec.notnull:
                    errors.append(f"{where}: {column} is NOT NULL")
            typed[name].append(values)
            for constraint, expression in table.checks.items():
                if compile_sql(expression)(values) is False:
                    errors.append(f"{where}: CHECK {constraint} failed: {' '.join(expression.split())}")

    for name, rows in typed.items():
        for unique in schema[name].uniques:
            seen = set()
            keys = [compile_sql(column) for column in unique.columns]
            predicate = compile_sql(unique.where) if unique.where else None
            for row in rows:
                if predicate and predicate(row) is not True:
                    continue
                key = tuple(hashable(k(row)) for k in keys)
                if None in key and not unique.nulls_equal:
                    continue
                if key in seen:
                    errors.append(f"{name}: unique {unique.name} {unique.columns} violated by {key}")
                seen.add(key)
        for foreign in schema[name].fks:
            if foreign.target.startswith("auth."):
                if any(row[foreign.columns[0]] is not None for row in rows):
                    errors.append(f"{name}: {foreign.name} points to {foreign.target}, which the seed cannot contain")
                continue
            targets = {tuple(row[c] for c in foreign.target_columns) for row in typed.get(foreign.target, [])}
            for row in rows:
                key = tuple(row[c] for c in foreign.columns)
                if None not in key and key not in targets:
                    errors.append(f"{name}: foreign key {foreign.name} {key} has no row in {foreign.target}")
    return errors
