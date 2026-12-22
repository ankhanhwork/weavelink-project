import {redirect} from "next/navigation";
// The v4.2 flexible-order terms (S32) are retired; Batch terms are on the production option page.
export default function Page(){redirect("/orders");}
