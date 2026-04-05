import bcrypt from "bcryptjs";
import { db, runMigrations } from "./index";

runMigrations();

const ADMIN_EMAIL = "admin@yoliday.com";
const ADMIN_PASSWORD = "admin123";

const existingAdmin = db
  .prepare("SELECT id FROM users WHERE email = ?")
  .get(ADMIN_EMAIL);

if (existingAdmin) {
  console.log("Admin already exists, skipping seed.");
} else {
  const passwordHash = bcrypt.hashSync(ADMIN_PASSWORD, 10);

  db.prepare(
    `
      INSERT INTO users (email, password_hash, role)
      VALUES (?, ?, 'admin')
    `
  ).run(ADMIN_EMAIL, passwordHash);

  console.log(`Admin seeded: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
}

db.close();
