"use client";

import { useMemo } from "react";

type CalendlyEmbedProps = {
  eventTypeUrl?: string | null;
  fallbackLabel?: string;
};

export function CalendlyEmbed({
  eventTypeUrl,
  fallbackLabel = "Calendly event type",
}: CalendlyEmbedProps) {
  const src = useMemo(() => {
    if (!eventTypeUrl) {
      return "";
    }
    const hasQuery = eventTypeUrl.includes("?");
    return `${eventTypeUrl}${hasQuery ? "&" : "?"}hide_event_type_details=1&hide_gdpr_banner=1`;
  }, [eventTypeUrl]);

  if (!eventTypeUrl) {
    return (
      <div className="card">
        <p className="muted">
          This practitioner has not configured a {fallbackLabel}. The admin can
          add it in the Management Dashboard.
        </p>
      </div>
    );
  }

  return (
    <iframe
      title="Calendly booking widget"
      src={src}
      className="calendly-frame"
      loading="lazy"
    />
  );
}
