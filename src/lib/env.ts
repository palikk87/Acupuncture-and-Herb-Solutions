export const env = {
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  APP_BASE_URL: process.env.APP_BASE_URL ?? "http://localhost:3000",
  CALENDLY_PAT:
    process.env.CALENDLY_PAT ?? process.env.CALENDLY_PERSONAL_ACCESS_TOKEN ?? "",
  CALENDLY_WEBHOOK_SECRET: process.env.CALENDLY_WEBHOOK_SECRET ?? "",
  OPENAI_API_KEY: process.env.OPENAI_API_KEY ?? "",
  OPENAI_MODEL: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
  PAYMENT_PROVIDER: process.env.PAYMENT_PROVIDER ?? "stripe",
  PAYMENT_API_BASE_URL: process.env.PAYMENT_API_BASE_URL ?? "",
  PAYMENT_DASHBOARD_BEARER_TOKEN:
    process.env.PAYMENT_DASHBOARD_BEARER_TOKEN ?? "",
  PAYMENT_WEBHOOK_SECRET: process.env.PAYMENT_WEBHOOK_SECRET ?? "",
  GITHUB_TOKEN: process.env.GITHUB_TOKEN ?? "",
  GITHUB_OWNER: process.env.GITHUB_OWNER ?? "",
  GITHUB_REPO: process.env.GITHUB_REPO ?? "",
} as const;

export function requireEnv(value: string, name: string): string {
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function getRequiredEnv(name: keyof typeof env): string {
  return requireEnv(env[name], name);
}

export function isFeatureEnabled(name: string): boolean {
  const value = process.env[name];
  return value === "1" || value === "true" || value === "yes";
}
