import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

const productSchema = z.object({
  name: z.string().min(2),
  description: z.string().min(10),
  category: z.string().min(2),
  tcm_properties: z.array(z.string()).default([]),
  price_cents: z.number().int().min(0),
  sku: z.string().min(2),
  stock: z.number().int().min(0),
  is_active: z.boolean().optional().default(true),
});

export async function GET() {
  await requireRole(["admin", "super_admin"]);
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("updated_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: "Could not fetch products.", details: error.message },
      { status: 500 },
    );
  }

  return NextResponse.json({ products: data ?? [] });
}

export async function POST(request: Request) {
  await requireRole(["admin", "super_admin"]);
  const body = await request.json().catch(() => null);
  const parsed = productSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("products")
    .insert(parsed.data)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Could not create product.", details: error.message },
      { status: 500 },
    );
  }

  return NextResponse.json({ product: data }, { status: 201 });
}
