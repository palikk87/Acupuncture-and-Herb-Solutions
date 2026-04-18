import { NextResponse } from "next/server";
import { z } from "zod";
import { runAiConsultation } from "@/lib/ai";
import { getSessionContext } from "@/lib/auth";
import { createSupabaseServerClient, createSupabaseServiceClient } from "@/lib/supabase/server";

const requestSchema = z.object({
  question: z.string().min(5),
});

export async function POST(request: Request) {
  const payload = await request.json().catch(() => null);
  const parsed = requestSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    const [productsResult, practitionersResult, session] = await Promise.all([
      supabase
        .from("products")
        .select("*")
        .eq("is_active", true)
        .order("updated_at", { ascending: false })
        .limit(50),
      supabase
        .from("practitioners")
        .select("*")
        .eq("is_active", true)
        .order("updated_at", { ascending: false })
        .limit(50),
      getSessionContext(),
    ]);

    if (productsResult.error) {
      throw productsResult.error;
    }

    if (practitionersResult.error) {
      throw practitionersResult.error;
    }

    const consultation = await runAiConsultation(
      parsed.data.question,
      productsResult.data ?? [],
      practitionersResult.data ?? [],
    );

    if (session) {
      const supabase = createSupabaseServiceClient();
      await supabase.from("ai_conversations").insert({
        user_id: session.userId,
        session_id: globalThis.crypto.randomUUID(),
        user_message: parsed.data.question,
        response_message: consultation.answer,
      });
    }

    return NextResponse.json(consultation);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to process consultation", details: String(error) },
      { status: 500 },
    );
  }
}
