import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

const practitionerSchema = z.object({
  name: z.string().min(2),
  specialty: z.string().min(2),
  bio: z.string().min(10).optional().nullable(),
  calendly_user_uri: z.string().url().optional().nullable(),
  calendly_event_type_uri: z.string().url().optional().nullable(),
  languages: z.array(z.string()).default([]),
  is_active: z.boolean().default(true),
});

export async function GET() {
  try {
    await requireRole(["admin", "super_admin"]);
    const supabase = createSupabaseServiceClient();
    const { data, error } = await supabase
      .from("practitioners")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ practitioners: data ?? [] });
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}

export async function POST(request: Request) {
  try {
    await requireRole(["admin", "super_admin"]);
    const payload = practitionerSchema.parse(await request.json());
    const supabase = createSupabaseServiceClient();

    const { data, error } = await supabase
      .from("practitioners")
      .insert(payload)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ practitioner: data }, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.flatten() }, { status: 400 });
    }
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}
