import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

const localEnv = new URL("../../.env", import.meta.url);
if (existsSync(localEnv)) loadEnvFile(localEnv);

// The contract PDF embeds these fonts at runtime, so both routes that render it must ship them.
const contractFonts = ["400-normal", "700-normal", "400-italic"].flatMap(style => ["latin", "vietnamese"].map(subset => `../../node_modules/@fontsource/tinos/files/tinos-${subset}-${style}.woff`));

export default {
  // ExcelJS loads an unzip library with an optional AWS client that this app never uses.
  serverExternalPackages: ["exceljs"], transpilePackages: ["@weavelink/auth"],outputFileTracingIncludes:{"/api/admin/products/images/[id]":["../storefront/demo-assets/*.png"],"/api/admin/orders/[id]/actions":contractFonts,"/api/admin/contracts/templates":contractFonts} };
