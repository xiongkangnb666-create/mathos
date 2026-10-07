import { localDb } from "../src/server/local";
const email = process.argv[2]?.toLowerCase();
if (!email) {
  console.error("Usage: pnpm admin your@email.com");
  process.exit(1);
}
const r = localDb()
  .prepare("UPDATE users SET admin=1 WHERE email=?")
  .run(email);
if (!r.changes) {
  console.error("Account not found. Register it first.");
  process.exit(1);
}
console.log("Local administrator granted. Sign out and sign in again.");
