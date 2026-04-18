import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { assertPermission, requireRole } from "@/lib/auth";
import { env } from "@/lib/env";
import {
  encryptGitHubSecret,
  fetchRepoPublicKey,
  updateRepositorySecret,
} from "@/lib/github-secrets";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

const payloadSchema = z.object({
  target: z.enum(["github_secret", "supabase_setting"]),
  key: z.string().min(2).max(80),
  value: z.string().min(1),
});

async function assertEnvironmentAccess() {
  const session = await requireRole(["admin", "super_admin"]);
  if (session.role !== "super_admin") {
    assertPermission(session, "manage_environment");
  }
  return session;
}

export async function POST(request: NextRequest) {
  try {
    const session = await assertEnvironmentAccess();
    const parsed = payloadSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid payload.",
          details: parsed.error.flatten(),
        },
        { status: 400 },
      );
    }

    const { target, key, value } = parsed.data;

    if (target === "github_secret") {
      if (session.role !== "super_admin") {
        return NextResponse.json(
          { error: "Only super admins can manage GitHub secrets." },
          { status: 403 },
        );
      }
      const publicKey = await fetchRepoPublicKey({
        owner: env.GITHUB_OWNER,
        repo: env.GITHUB_REPO,
        token: env.GITHUB_TOKEN,
      });
      const encryptedValue = encryptGitHubSecret(value, publicKey.key);
      await updateRepositorySecret({
        owner: env.GITHUB_OWNER,
        repo: env.GITHUB_REPO,
        token: env.GITHUB_TOKEN,
        secretName: key,
        keyId: publicKey.key_id,
        encryptedValue,
      });
      return NextResponse.json({ ok: true, target, key });
    }

    const client = createSupabaseServiceClient();
    const { error } = await client.from("system_settings").upsert(
      {
        key: `env.${key}`,
        value,
        is_sensitive: true,
      },
      { onConflict: "key" },
    );

    if (error) {
      if (error.message.includes("relation") && error.message.includes("system_settings")) {
        return NextResponse.json(
          {
            error:
              "Supabase system_settings table is not installed. Apply the latest schema migration before using supabase_setting updates.",
          },
          { status: 501 },
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, target, key });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to update environment.";
    const status = message.toLowerCase().includes("forbidden") ? 403 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function GET() {
  try {
    await assertEnvironmentAccess();
    return NextResponse.json({
      repository: `${env.GITHUB_OWNER}/${env.GITHUB_REPO}`,
      configurableKeys: [
        "NEXT_PUBLIC_SUPABASE_URL",
        "NEXT_PUBLIC_SUPABASE_ANON_KEY",
        "SUPABASE_SERVICE_ROLE_KEY",
        "CALENDLY_PAT",
        "CALENDLY_WEBHOOK_SECRET",
        "OPENAI_API_KEY",
        "PAYMENT_PROVIDER",
        "PAYMENT_API_BASE_URL",
        "PAYMENT_DASHBOARD_BEARER_TOKEN",
        "PAYMENT_WEBHOOK_SECRET",
      ],
      note: "Use POST to set GitHub secrets or Supabase system settings.",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to read environment info.";
    const status = message.toLowerCase().includes("forbidden") ? 403 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
