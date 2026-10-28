type Sort = "name" | "unit_price_vnd" | "created_at";

export function catalogInput(params: URLSearchParams, categories: readonly string[]) {
  const allowed = ["page", "page_size", "sort", "category"];
  const badRequest = () => Object.assign(new Error("Invalid catalog request"), { status: 400 });
  for (const key of params.keys()) {
    if (!allowed.includes(key) || params.getAll(key).length !== 1) throw badRequest();
  }
  const integer = (key: string, fallback: number, max: number) => {
    const input = params.get(key);
    if (input === null) return fallback;
    if (!/^[1-9][0-9]*$/.test(input)) throw badRequest();
    const value = Number(input);
    if (!Number.isSafeInteger(value) || value > max) throw badRequest();
    return value;
  };
  const pageSize = integer("page_size", 20, 100);
  const page = integer("page", 1, Math.floor(Number.MAX_SAFE_INTEGER / pageSize));
  const sort = params.get("sort") ?? "name";
  if (!["name", "unit_price_vnd", "created_at"].includes(sort)) throw badRequest();
  const category = params.get("category");
  if (category !== null && !categories.includes(category)) {
    throw Object.assign(new Error("Invalid catalog category"), { status: 422 });
  }
  return { page, pageSize, sort: sort as Sort, category };
}
