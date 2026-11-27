import type { ConnectionOptions } from "node:tls";
import { SUPABASE_ROOT_CA } from "./supabase-ca";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]", "db"]);

// Options that would override the ssl setting below, or that node-pg does not understand.
const DROPPED_PARAMS = ["sslmode", "sslrootcert", "sslcert", "sslkey", "uselibpqcompat", "pgbouncer", "connection_limit"];

export function isSupabaseHost(hostname: string): boolean {
  return hostname.endsWith(".supabase.com") || hostname.endsWith(".supabase.co");
}

/**
 * Connection settings for the app's database. A database on this computer is used as is. Any other is
 * reached over TLS with the certificate checked, so nobody between Vercel and Supabase can read or
 * change the traffic. Supabase's own root certificate is pinned, because Node does not trust it.
 */
export function connectionOptions(raw: string | undefined): { connectionString?: string; ssl?: ConnectionOptions } {
  if (!raw) return { connectionString: raw };
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { connectionString: raw };
  }
  if (LOCAL_HOSTS.has(url.hostname)) return { connectionString: raw };

  for (const name of DROPPED_PARAMS) url.searchParams.delete(name);
  const ssl: ConnectionOptions = isSupabaseHost(url.hostname)
    ? { ca: SUPABASE_ROOT_CA, rejectUnauthorized: true }
    : { rejectUnauthorized: true };
  return { connectionString: url.toString(), ssl };
}
