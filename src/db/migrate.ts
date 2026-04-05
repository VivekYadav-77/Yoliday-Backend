import { runMigrations } from "./index";
import { db } from "./index";

runMigrations();

console.log("Database migration complete.");
db.close();
