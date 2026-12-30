import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import path from "node:path";
import fs from "node:fs";

const dataDir = path.resolve(process.cwd(), ".local-pgdata");
fs.mkdirSync(dataDir, { recursive: true });

async function main() {
  const db = new PGlite(dataDir);
  await db.waitReady;

  const server = new PGLiteSocketServer({
    db,
    host: "127.0.0.1",
    port: 5432,
    maxConnections: 20,
    idleTimeout: 0,
  });

  await server.start();
  console.log(`[local-pg] PGlite PostgreSQL server listening on ${server.getServerConn()} (data: ${dataDir})`);

  const shutdown = async () => {
    console.log("[local-pg] Shutting down...");
    await server.stop();
    await db.close();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("[local-pg] Fatal error:", err);
  process.exit(1);
});
