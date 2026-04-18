import type { NextRequest } from "next/server";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import {
  upsertCalendlyAppointmentFromWebhook,
} from "@/lib/calendly";
import { verifyCalendlyWebhookSignature } from "@/lib/security";

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("calendly-webhook-signature");
  const webhookSecret = process.env.CALENDLY_WEBHOOK_SECRET;

  if (!verifyCalendlyWebhookSignature(rawBody, signature, webhookSecret)) {
    return Response.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: "Malformed webhook payload." }, { status: 400 });
  }

  const supabase = createSupabaseServiceClient();
  const eventType = (payload as { event?: string })?.event;

  if (!eventType) {
    return Response.json(
      { error: "Webhook event type was missing." },
      { status: 400 },
    );
  }

  if (eventType.startsWith("invitee.")) {
    const { error } = await upsertCalendlyAppointmentFromWebhook(payload, supabase);
    if (error) {
      return Response.json({ error: error.message }, { status: 500 });
    }
  }

  return Response.json({ received: true });
}
