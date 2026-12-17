import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

const localEnv = new URL("../../.env", import.meta.url);
if (existsSync(localEnv)) loadEnvFile(localEnv);

export default { transpilePackages: ["@weavelink/auth"],outputFileTracingIncludes:{"/api/admin/products/images/[id]":["../storefront/demo-assets/*.png"],"/api/admin/orders/[id]/actions":["../../node_modules/@fontsource/noto-sans/files/noto-sans-latin-400-normal.woff","../../node_modules/@fontsource/noto-sans/files/noto-sans-vietnamese-400-normal.woff","../../node_modules/@fontsource/noto-sans/files/noto-sans-latin-700-normal.woff","../../node_modules/@fontsource/noto-sans/files/noto-sans-vietnamese-700-normal.woff"],"/api/admin/contracts/templates":["../../node_modules/@fontsource/noto-sans/files/noto-sans-latin-400-normal.woff","../../node_modules/@fontsource/noto-sans/files/noto-sans-vietnamese-400-normal.woff","../../node_modules/@fontsource/noto-sans/files/noto-sans-latin-700-normal.woff","../../node_modules/@fontsource/noto-sans/files/noto-sans-vietnamese-700-normal.woff"]} };
