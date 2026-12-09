import {categoryList,saveCategory} from "../../../../lib/category-admin";
export const runtime="nodejs";
export async function GET(request:Request){return categoryList(request);}
export async function POST(request:Request){return saveCategory(request);}
