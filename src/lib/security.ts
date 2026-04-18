import crypto from "node:crypto";
import type { AppRole } from "@/lib/types";

export function safeCompare(rawValue: string, expectedValue: string): boolean {
  const incoming = Buffer.from(rawValue);
  const expected = Buffer.from(expectedValue);
  if (incoming.length !== expected.length) {
    return false;
  }

  return crypto.timingSafeEqual(incoming, expected);
}

export function verifyCalendlyWebhookSignature(
  rawPayload: string,
  signatureHeader: string | null,
  webhookSecret: string | undefined,
): boolean {
  if (!signatureHeader || !webhookSecret) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawPayload)
    .digest("hex");

  const normalized = signatureHeader.replace(/^sha256=/, "");
  return safeCompare(normalized, expected);
}

export const ROLE_HIERARCHY: Record<AppRole, number> = {
  standard_user: 1,
  admin: 2,
  super_admin: 3,
};

export function roleAtLeast(role: AppRole, minimum: AppRole): boolean {
  return ROLE_HIERARCHY[role] >= ROLE_HIERARCHY[minimum];
}
