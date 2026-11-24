type Sort = "name" | "unit_price_vnd" | "price_desc" | "created_at" | "relevance";

export function catalogInput(params: URLSearchParams, categories: readonly string[], choices: {sizes: readonly string[]; colors: readonly string[];materials?:readonly string[]} = {sizes: [], colors: []}) {
  const allowed = ["page", "page_size", "sort", "category", "scope", "q", "size", "color", "material", "min_price", "max_price", "view", "cat", "sub", "industry", "audience", "print"];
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
  const sort = params.get("sort") ?? (params.get("q")?.trim()?"relevance":"name");
  if (!["name", "unit_price_vnd", "price_desc", "created_at", "relevance"].includes(sort)) throw badRequest();
  const category = params.get("category")??params.get("scope");
  if(params.has("category")&&params.has("scope")&&params.get("category")!==params.get("scope"))throw Object.assign(new Error("Conflicting scope"),{status:422});
  if (category !== null && !categories.includes(category)) {
    throw Object.assign(new Error("Invalid catalog category"), { status: 422 });
  }
  const q = params.get("q")?.trim() || null;
  if (q && (Array.from(q).length > 100 || q.includes("\0"))) throw Object.assign(new Error("Invalid search"), { status: 422 });
  const size = params.get("size"), color = params.get("color");
  if ((size !== null && !choices.sizes.includes(size)) || (color !== null && !choices.colors.includes(color))) {
    throw Object.assign(new Error("Invalid catalog option"), { status: 422 });
  }
  const view=params.get("view");
  if(view!==null&&view!=="styles")throw badRequest();
  const material=params.get("material");
  if(material!==null&&!choices.materials?.includes(material))throw Object.assign(new Error("Invalid material"),{status:422});
  const price=(key:string)=>{const raw=params.get(key);if(raw===null)return null;if(!/^\d+$/.test(raw)||!Number.isSafeInteger(Number(raw)))throw Object.assign(new Error("Invalid price"),{status:422});return Number(raw);};
  const minPrice=price("min_price"),maxPrice=price("max_price");
  if(minPrice!==null&&maxPrice!==null&&minPrice>maxPrice)throw Object.assign(new Error("Invalid price range"),{status:422});
  // MFG-04 5.6: taxonomy codes are checked against the database by the caller; here only their shape.
  const code=(key:string)=>{const v=params.get(key);if(v!==null&&!/^[a-z][a-z0-9_]{1,39}$/.test(v))throw Object.assign(new Error("Invalid "+key),{status:422});return v;};
  const cat=code("cat"),sub=code("sub"),industry=code("industry"),print=code("print"),audience=params.get("audience");
  if(audience!==null&&!["unisex","male","female"].includes(audience))throw Object.assign(new Error("Invalid audience"),{status:422});
  return { page, pageSize, sort: sort as Sort, category, q, size, color,material,minPrice,maxPrice,styles:view==="styles",cat,sub,industry,audience,print };

}
