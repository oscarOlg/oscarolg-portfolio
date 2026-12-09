// Makes ADMIN_PASSWORD_HASH for .env.local / Vercel. Run: pnpm --filter photo admin:hash-password
// Type the password and press Enter. Only the hash is printed; store the password in your password manager.
import { createInterface } from "node:readline/promises";
import { hashPassword } from "../src/lib/auth/password.ts";

const rl = createInterface({ input: process.stdin, output: process.stderr });
const password = (await rl.question("Admin password (12+ characters): ")).trim();
rl.close();

if (password.length < 12) {
  console.error("Too short. Use at least 12 characters (a few random words work well).");
  process.exit(1);
}
console.log(await hashPassword(password));
