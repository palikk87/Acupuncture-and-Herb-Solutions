import { cache } from "react";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  AppRole,
  PermissionDefinition,
  PermissionKey,
  ProfileRow,
} from "@/lib/types";

export const APP_PERMISSIONS: PermissionDefinition[] = [
  {
    key: "manage_users",
    label: "Manage users and practitioners",
    description: "Create, update, and deactivate user and practitioner records.",
  },
  {
    key: "manage_inventory",
    label: "Manage inventory",
    description:
      "Update product catalog metadata including stock, pricing, and descriptions.",
  },
  {
    key: "manage_schedule",
    label: "Manage appointments",
    description:
      "Review and adjust practitioner appointments synchronized from Calendly.",
  },
  {
    key: "manage_finance",
    label: "Manage finance settings",
    description:
      "Configure payment gateways and review financial transaction reporting.",
  },
  {
    key: "manage_environment",
    label: "Manage environment configuration",
    description:
      "Apply environment and secret updates for Supabase, Calendly, and GitHub integrations.",
  },
];

const allowedPermissions = new Set(APP_PERMISSIONS.map((entry) => entry.key));

export type SessionContext = {
  userId: string;
  email: string | null;
  role: AppRole;
  permissions: PermissionKey[];
  profile: ProfileRow | null;
};

function parseRole(value: unknown): AppRole {
  if (value === "super_admin" || value === "admin" || value === "standard_user") {
    return value;
  }
  return "standard_user";
}

function parsePermissions(value: unknown): PermissionKey[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter(
    (entry): entry is PermissionKey =>
      typeof entry === "string" && allowedPermissions.has(entry as PermissionKey),
  );
}

export const getSessionContext = cache(async (): Promise<SessionContext | null> => {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle<ProfileRow>();

  if (error) {
    throw error;
  }

  let normalizedProfile = profile ?? null;
  if (!normalizedProfile) {
    const { data: createdProfile, error: createProfileError } = await supabase
      .from("profiles")
      .insert({
        id: user.id,
        email: user.email ?? "",
        full_name:
          typeof user.user_metadata?.full_name === "string"
            ? user.user_metadata.full_name
            : null,
        role: "standard_user",
      })
      .select("*")
      .single<ProfileRow>();

    if (createProfileError) {
      throw createProfileError;
    }

    normalizedProfile = createdProfile;
  }

  const role = parseRole(normalizedProfile?.role);
  const permissions = parsePermissions(normalizedProfile?.permissions);

  return {
    userId: user.id,
    email: user.email ?? null,
    role,
    permissions,
    profile: normalizedProfile,
  };
});

export async function requireSessionContext(): Promise<SessionContext> {
  const session = await getSessionContext();
  if (!session) {
    redirect("/login");
  }

  return session;
}

export async function requireRole(roles: AppRole[]): Promise<SessionContext> {
  const session = await requireSessionContext();
  if (!roles.includes(session.role)) {
    redirect("/");
  }

  return session;
}

export function hasPermission(
  session: SessionContext,
  permission: PermissionKey,
): boolean {
  if (session.role === "super_admin") {
    return true;
  }

  return session.permissions.includes(permission);
}

export function assertPermission(
  session: SessionContext,
  permission: PermissionKey,
): void {
  if (!hasPermission(session, permission)) {
    throw new Error(`Forbidden: missing permission "${permission}"`);
  }
}
