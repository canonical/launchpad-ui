import postgres from "postgres";
import {
  DATABASE_SSL_MODE,
  POSTGRESQL_DB_CONNECT_STRING,
} from "$app/env/private";

export const sql = postgres(POSTGRESQL_DB_CONNECT_STRING, {
  ssl: DATABASE_SSL_MODE === "require" ? "require" : false,
});
