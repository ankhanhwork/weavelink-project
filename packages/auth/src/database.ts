import "server-only";
import pg from "pg";
import type { PoolClient } from "pg";
import { supabaseCa } from "./supabase-ca.ts";
import { log, telemetry } from "./telemetry.ts";

const devRuntime = globalThis as typeof globalThis & { weavelinkDevelopmentPool?: pg.Pool };
let pool = process.env.NODE_ENV === "development" ? devRuntime.weavelinkDevelopmentPool : undefined;

async function withConnection<T>(role: "auth" | "catalog" | "mailer" | "orders", operation: (client: PoolClient) => Promise<T>): Promise<T> {
  if (!pool) {
    if (!process.env.DATABASE_URL) throw new Error("Database connection is not configured");
    const url = new URL(process.env.DATABASE_URL);
    if (!/^weavelink_web(?:\.[a-z]+)?$/.test(decodeURIComponent(url.username))) throw new Error("A restricted runtime database login is required");
    // Serverless requests and local hot reloads should share the pooler's transaction slots.
    const useTransactionPool = process.env.VERCEL === "1" || process.env.NODE_ENV === "development";
    if (useTransactionPool && url.hostname.endsWith(".pooler.supabase.com") && url.port === "5432") url.port = "6543";
    // URL sslmode must not override certificate validation in node-postgres.
    for (const key of ["sslmode", "sslcert", "sslkey", "sslrootcert"]) url.searchParams.delete(key);
    pool = new pg.Pool({ connectionString: url.toString(), ssl: { rejectUnauthorized: true, ca: supabaseCa }, max: 3,
      connectionTimeoutMillis: process.env.NODE_ENV === "development" ? 12000 : 5000,
      idleTimeoutMillis: 10000, application_name: "weavelink-auth" });
    pool.on("error", () => log("error", "database pool unavailable"));
    telemetry.pools.add(pool);
    if (process.env.NODE_ENV === "development") devRuntime.weavelinkDevelopmentPool = pool;
  }
  const client = await pool.connect().catch((error: unknown) => {
    telemetry.connectionFailures++;
    log("error", "database connection failed", { code: (error as { code?: string }).code });
    if (error instanceof Error && /connection timeout|timeout exceeded when trying to connect/i.test(error.message)) {
      throw Object.assign(new Error("Database connection timed out", { cause: error }), { code: "DB_CONNECTION_TIMEOUT" });
    }
    throw error;
  });
  try {
    if(role==="catalog"){
      // Keep discovery to three network round trips without caching visibility or product versions.
      await client.query("begin isolation level repeatable read; set local role weavelink_catalog; set local statement_timeout = '5s'");
    }else{
      await client.query(`begin; set local role weavelink_${role}; set local statement_timeout = '5s'`);
    }
    const result = await operation(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export const withAuthConnection = <T>(operation: (client: PoolClient) => Promise<T>) => withConnection("auth", operation);
export const withCatalogConnection = <T>(operation: (client: PoolClient) => Promise<T>) => withConnection("catalog", operation);
export const withMailerConnection = <T>(operation: (client: PoolClient) => Promise<T>) => withConnection("mailer", operation);
export const withOrdersConnection = <T>(operation: (client: PoolClient) => Promise<T>) => withConnection("orders", operation);
