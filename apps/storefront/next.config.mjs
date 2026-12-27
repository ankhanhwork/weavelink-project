import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

const localEnv = new URL("../../.env", import.meta.url);
if (existsSync(localEnv)) loadEnvFile(localEnv);

export default {
  env: {
    NEXT_PUBLIC_TRYON_REALTIME: process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL).origin : "",
    NEXT_PUBLIC_TRYON_KEY: process.env.SUPABASE_PUBLISHABLE_KEY?.startsWith("sb_publishable_") ? process.env.SUPABASE_PUBLISHABLE_KEY : "",
  },
  transpilePackages: ["@weavelink/auth"],
  outputFileTracingIncludes: { "/api/catalog/images/[id]": ["./demo-assets/*.png"] },
};
