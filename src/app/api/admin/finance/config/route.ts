import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

const financialConfigSchema = z.object({
  gateway: z.enum(["stripe", "paypal", "square", "other"]),
  merchant_id: z.string().min(2),
  tax_rate: z.number().min(0).max(100),
  mode: z.string().min(2),
  is_active: z.boolean().default(true),
});

export async function GET() {
  const session = await requireRole(["admin", "super_admin"]);
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("payment_configs")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json({ config: data, role: session.role });
}

export async function PUT(request: Request) {
  const session = await requireRole(["super_admin"]);
  const parsed = financialConfigSchema.safeParse(await request.json());
  if (!parsed.success) {
    return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const supabase = createSupabaseServiceClient();
  const payload = {
    ...parsed.data,
    updated_by: session.userId,
  };

  const { data: existingConfig, error: existingError } = await supabase
    .from("payment_configs")
    .select("id")
    .eq("gateway", payload.gateway)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existingError) {
    return Response.json({ error: existingError.message }, { status: 500 });
  }

  const mutation = existingConfig
    ? supabase.from("payment_configs").update(payload).eq("id", existingConfig.id)
    : supabase.from("payment_configs").insert(payload);

  const { data, error } = await mutation.select("*").single();

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json({ config: data });
}
