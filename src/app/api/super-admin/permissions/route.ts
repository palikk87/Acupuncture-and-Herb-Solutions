import { z } from "zod";
import { hasPermission, requireRole } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import type { PermissionKey } from "@/lib/types";

const payloadSchema = z.object({
  profileId: z.string().uuid(),
  permission: z.custom<PermissionKey>(),
  enabled: z.boolean(),
});

export async function PUT(req: Request) {
  const session = await requireRole(["super_admin"]);
  if (!hasPermission(session, "manage_environment")) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = payloadSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid payload", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const supabase = createSupabaseServiceClient();
  const { profileId, permission, enabled } = parsed.data;

  if (enabled) {
    const { data, error } = await supabase
      .from("permissions_matrix")
      .upsert(
        {
          profile_id: profileId,
          permission,
          enabled: true,
        },
        { onConflict: "profile_id,permission" },
      )
      .select("*")
      .single();

    if (error) {
      return Response.json({ error: error.message }, { status: 500 });
    }

    return Response.json({ permission: data });
  }

  const { error } = await supabase
    .from("permissions_matrix")
    .delete()
    .eq("profile_id", profileId)
    .eq("permission", permission);

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json({ success: true });
}
