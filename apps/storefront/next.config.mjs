import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

const localEnv = new URL("../../.env", import.meta.url);
if (existsSync(localEnv)) loadEnvFile(localEnv);

export default {
  transpilePackages: ["@weavelink/auth"],
  outputFileTracingIncludes: { "/api/catalog/images/[id]": ["./demo-assets/*.png"] },
};
