import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getEnv } from "@/lib/env";

export async function GET() {
  const env = getEnv();
  let dbHealthy = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbHealthy = true;
  } catch {
    dbHealthy = false;
  }

  return NextResponse.json(
    {
      status: dbHealthy ? "healthy" : "degraded",
      environment: env.NODE_ENV,
      database: dbHealthy ? "connected" : "error",
      authProvider: env.AUTH_PROVIDER,
      storageProvider: env.STORAGE_PROVIDER,
      paymentProvider: env.PAYMENT_PROVIDER,
      emailProvider: env.EMAIL_PROVIDER,
      timestamp: new Date().toISOString(),
    },
    { status: dbHealthy ? 200 : 503 }
  );
}
