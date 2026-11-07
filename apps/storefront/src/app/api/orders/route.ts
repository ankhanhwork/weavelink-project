import {createOrder,listOrders} from "../../../lib/orders";
export const runtime="nodejs";
export const GET=listOrders;
export const POST=createOrder;
