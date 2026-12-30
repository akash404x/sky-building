import { execSync } from "node:child_process";

if (process.env.NODE_ENV === "production") {
  console.error("[demo-reset] REFUSED: Cannot run demo reset in production!");
  process.exit(1);
}

console.log("[demo-reset] Resetting local demo database...");
execSync("npx tsx prisma/seed.ts", { stdio: "inherit" });
console.log("[demo-reset] Done.");
