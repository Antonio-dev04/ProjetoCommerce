import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  postgresClient?: ReturnType<typeof postgres>;
};

function getClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not configured. Add it to .env.local or your environment.",
    );
  }
  if (!globalForDb.postgresClient) {
    globalForDb.postgresClient = postgres(connectionString, {
      max: 10,
      idle_timeout: 20,
      connect_timeout: 15,
      prepare: false,
    });
  }
  return globalForDb.postgresClient;
}

export function getDb() {
  return drizzle(getClient(), { schema });
}

export type Database = ReturnType<typeof getDb>;
