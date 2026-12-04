import pg from "pg";
import crypto from "node:crypto";

const { Pool } = pg;
export const pool = new Pool({
  host: "localhost",
  port: 5432,
  user: "postgres",
  password: "admin123",
  database: "perpustakaan",
});