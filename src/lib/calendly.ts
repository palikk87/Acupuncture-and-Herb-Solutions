import type { SupabaseClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";
import { verifyCalendlyWebhookSignature } from "@/lib/security";

export type CalendlyEventType = {
  uri: string;
  name: string;
  scheduling_url: string;
  duration: number;
  active: boolean;
};

type CalendlyApiList<T> = {
  collection: T[];
};

export async function listCalendlyEventTypes(
  practitionerUri: string,
): Promise<CalendlyEventType[]> {
  if (!env.CALENDLY_PAT || !practitionerUri) {
    return [];
  }

  const endpoint = new URL("https://api.calendly.com/event_types");
  endpoint.searchParams.set("user", practitionerUri);
  endpoint.searchParams.set("active", "true");

  const response = await fetch(endpoint, {
    headers: {
      Authorization: `Bearer ${env.CALENDLY_PAT}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Calendly API error: ${response.status} ${response.statusText}`);
  }

  const payload = (await response.json()) as CalendlyApiList<CalendlyEventType>;
  return payload.collection ?? [];
}

type InviteeWebhookPayload = {
  event?: string;
  payload?: {
    event: string;
    invitee: string;
    email?: string;
    status?: string;
    timezone?: string;
    start_time?: string;
    end_time?: string;
    scheduled_event?: {
      start_time?: string;
      end_time?: string;
      event_memberships?: Array<{
        user?: string;
      }>;
    };
  };
};

export { verifyCalendlyWebhookSignature };

export function mapInviteeWebhookToAppointment(
  rawPayload: Record<string, unknown>,
): Record<string, unknown> | null {
  const webhook = rawPayload as InviteeWebhookPayload;
  const payload = webhook.payload;
  if (!payload?.event || !payload.invitee) {
    return null;
  }

  return {
    calendly_event_uri: payload.event,
    calendly_invitee_uri: payload.invitee,
    invitee_email: payload.email ?? "unknown@unknown.local",
    start_time:
      payload.scheduled_event?.start_time ?? payload.start_time ?? new Date().toISOString(),
    end_time:
      payload.scheduled_event?.end_time ??
      payload.end_time ??
      payload.scheduled_event?.start_time ??
      payload.start_time ??
      new Date().toISOString(),
    timezone: payload.timezone ?? null,
    status: payload.status ?? "scheduled",
    payload: rawPayload,
  };
}

export async function upsertCalendlyAppointmentFromWebhook(
  rawPayload: unknown,
  supabase: SupabaseClient,
): Promise<{ error?: Error }> {
  const webhook = rawPayload as InviteeWebhookPayload;
  const payload = webhook.payload;
  if (!payload?.event || !payload.invitee) {
    return { error: new Error("Webhook payload missing event or invitee URI.") };
  }

  const practitionerUri = payload.scheduled_event?.event_memberships?.[0]?.user ?? null;
  let practitionerId: string | null = null;
  if (practitionerUri) {
    const { data: practitioner } = await supabase
      .from("practitioners")
      .select("id")
      .eq("calendly_user_uri", practitionerUri)
      .maybeSingle();
    practitionerId = practitioner?.id ?? null;
  }

  const row = {
    calendly_event_uri: payload.event,
    calendly_invitee_uri: payload.invitee,
    practitioner_id: practitionerId,
    invitee_email: payload.email ?? "unknown@unknown.local",
    start_time:
      payload.scheduled_event?.start_time ?? payload.start_time ?? new Date().toISOString(),
    end_time:
      payload.scheduled_event?.end_time ??
      payload.end_time ??
      payload.scheduled_event?.start_time ??
      payload.start_time ??
      new Date().toISOString(),
    timezone: payload.timezone ?? null,
    status: payload.status ?? "scheduled",
    payload: rawPayload as Record<string, unknown>,
  };

  const { error } = await supabase
    .from("appointments")
    .upsert(row, { onConflict: "calendly_invitee_uri" });

  if (error) {
    return { error: new Error(error.message) };
  }

  return {};
}
