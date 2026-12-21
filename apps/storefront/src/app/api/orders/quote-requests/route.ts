import {createQuoteRequest,listQuoteRequests} from "../../../../lib/orders";
export const runtime="nodejs";
export const GET=listQuoteRequests;
export const POST=createQuoteRequest;
