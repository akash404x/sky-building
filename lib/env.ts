import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_NAME: z.string().default("Sky Building"),
  NEXT_PUBLIC_APP_URL: z.string().default("http://localhost:3000"),
  APP_TIMEZONE: z.string().default("Asia/Kolkata"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  DIRECT_URL: z.string().optional(),
  AUTH_SECRET: z.string().min(16, "AUTH_SECRET must be at least 16 characters").default("sky-building-local-dev-secret-change-in-production-2026"),
  AUTH_PROVIDER: z.enum(["local", "supabase"]).default("local"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().optional().default(""),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional().default(""),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(""),
  STORAGE_PROVIDER: z.enum(["local", "supabase", "r2"]).default("local"),
  SUPABASE_STORAGE_BUCKET: z.string().default("sky-building-private"),
  R2_ACCOUNT_ID: z.string().optional().default(""),
  R2_ACCESS_KEY_ID: z.string().optional().default(""),
  R2_SECRET_ACCESS_KEY: z.string().optional().default(""),
  R2_BUCKET_NAME: z.string().optional().default(""),
  R2_ENDPOINT: z.string().optional().default(""),
  PAYMENT_PROVIDER: z.enum(["simulator", "razorpay"]).default("simulator"),
  RAZORPAY_KEY_ID: z.string().optional().default(""),
  RAZORPAY_KEY_SECRET: z.string().optional().default(""),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional().default(""),
  EMAIL_PROVIDER: z.enum(["local", "zoho", "resend"]).default("local"),
  RESEND_API_KEY: z.string().optional().default(""),
  EMAIL_FROM: z.string().default("Sky Building <noreply@skybuilding.local>"),
  ZOHO_SMTP_HOST: z.string().default("smtp.zoho.in"),
  ZOHO_SMTP_PORT: z.coerce.number().int().default(465),
  ZOHO_SMTP_USER: z.string().optional().default(""),
  ZOHO_SMTP_PASS: z.string().optional().default(""),
  CRON_SECRET: z.string().default("sky-building-local-cron-secret"),
  BACKUP_PRIMARY_PROVIDER: z.string().default("local-pg-dump"),
  BACKUP_SECONDARY_LOCATION_LABEL: z.string().default("Not Configured"),
  BACKUP_RETENTION_DAILY_DAYS: z.coerce.number().int().positive().default(30),
  BACKUP_RETENTION_WEEKLY_WEEKS: z.coerce.number().int().positive().default(12),
  BACKUP_RETENTION_MONTHLY_MONTHS: z.coerce.number().int().positive().default(12),
});

export type AppEnv = z.infer<typeof envSchema>;

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (cachedEnv) return cachedEnv;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error("[env] Invalid environment configuration:", parsed.error.flatten().fieldErrors);
    throw new Error("Invalid environment configuration");
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}

export function isSimulatorAllowed(): boolean {
  const env = getEnv();
  return env.NODE_ENV !== "production" && env.PAYMENT_PROVIDER === "simulator";
}
