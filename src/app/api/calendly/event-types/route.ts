import { NextRequest } from "next/server";
import { listCalendlyEventTypes } from "@/lib/calendly";

export async function GET(request: NextRequest) {
  const practitionerUri = request.nextUrl.searchParams.get("practitionerUri");
  if (!practitionerUri) {
    return Response.json(
      { error: "Query param practitionerUri is required" },
      { status: 400 },
    );
  }

  try {
    const data = await listCalendlyEventTypes(practitionerUri);
    return Response.json(data);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to fetch event types";
    return Response.json({ error: message }, { status: 500 });
  }
}
