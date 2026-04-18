import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

const querySchema = z.object({
  start: z.coerce.date(),
  end: z.coerce.date(),
});

export async function GET(request: Request) {
  await requireRole(["admin", "super_admin"]);
  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    start: url.searchParams.get("start"),
    end: url.searchParams.get("end"),
  });

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid date range." }, { status: 400 });
  }

  const { start, end } = parsed.data;
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("transactions")
    .select("amount_cents, status, gateway, created_at")
    .gte("created_at", start.toISOString())
    .lte("created_at", end.toISOString());

  if (error) {
    return NextResponse.json(
      { error: "Unable to fetch transaction analytics." },
      { status: 500 },
    );
  }

  const totals = (data ?? []).reduce(
    (acc, tx) => {
      acc.total += tx.amount_cents;
      acc.byGateway[tx.gateway] = (acc.byGateway[tx.gateway] ?? 0) + tx.amount_cents;
      if (tx.status === "succeeded") {
        acc.succeeded += tx.amount_cents;
      }
      return acc;
    },
    { total: 0, succeeded: 0, byGateway: {} as Record<string, number> },
  );

  return NextResponse.json({
    start,
    end,
    totals,
    transactions: data ?? [],
  });
}
