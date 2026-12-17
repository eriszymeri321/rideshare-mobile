import { readFile } from "node:fs/promises";
import nextEnv from "@next/env";
import { neon } from "@neondatabase/serverless";

nextEnv.loadEnvConfig(process.cwd());
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL mungon");

const sql = neon(process.env.DATABASE_URL);
const migration = await readFile(new URL("./schema-java14.sql", import.meta.url), "utf8");
const statements = migration.replace(/--.*$/gm, "").match(/[^;]+;/g);
if (!statements?.length) throw new Error("Migrimi Java 14 është bosh.");
for (const statement of statements) await sql.query(statement);
console.log("Migrimi Java 14 u aplikua.");
