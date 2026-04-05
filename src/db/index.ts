import fs from "fs";
import path from "path";
import Database from "better-sqlite3";
import dotenv from "dotenv";

dotenv.config();

const DEFAULT_DB_PATH = "./dev.db";
const databasePath = process.env.DATABASE_URL || DEFAULT_DB_PATH;
const resolvedDatabasePath = path.resolve(process.cwd(), databasePath);

const cleanupStaleJournalFile = (): void => {
  const journalPath = `${resolvedDatabasePath}-journal`;

  if (fs.existsSync(journalPath)) {
    try {
      fs.unlinkSync(journalPath);
    } catch {
      // Ignore locked journal files in constrained environments.
    }
  }
};

const resolveMigrationPath = (): string => {
  const candidatePaths = [
    path.resolve(process.cwd(), "src", "db", "migrations", "001_init.sql"),
    path.resolve(__dirname, "migrations", "001_init.sql"),
  ];

  const migrationPath = candidatePaths.find((candidate) => fs.existsSync(candidate));

  if (!migrationPath) {
    throw new Error("Migration file 001_init.sql was not found.");
  }

  return migrationPath;
};

cleanupStaleJournalFile();

export const db = new Database(resolvedDatabasePath);

db.pragma("foreign_keys = ON");
db.pragma("busy_timeout = 5000");
db.pragma("journal_mode = MEMORY");

export const runMigrations = (): void => {
  const migrationPath = resolveMigrationPath();
  const sql = fs.readFileSync(migrationPath, "utf-8");

  db.exec(sql);
};
