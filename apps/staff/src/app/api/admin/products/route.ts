import { staffCatalog } from "../../../../lib/staff-catalog";
export const GET = staffCatalog;
import { mutateProduct } from "../../../../lib/product-admin";
export async function POST(request:Request) {return mutateProduct(request);}
