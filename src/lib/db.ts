import "server-only";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";

// Local: file:local.db (zero setup). Production: libsql://<db>.turso.io + DATABASE_AUTH_TOKEN.
export const db = drizzle(
  createClient({
    url: process.env.DATABASE_URL || "file:local.db",
    authToken: process.env.DATABASE_AUTH_TOKEN,
  }),
);
