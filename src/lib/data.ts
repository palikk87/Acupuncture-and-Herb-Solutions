import { APP_PERMISSIONS } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  AppointmentRow,
  PaymentConfigRow,
  PermissionMatrixRow,
  PractitionerRow,
  ProductRow,
  ProfileRow,
} from "@/lib/types";

export async function getStoreProducts(filters?: {
  category?: string;
  tcmProperty?: string;
  onlyInStock?: boolean;
}): Promise<ProductRow[]> {
  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("products")
    .select("*")
    .eq("is_active", true)
    .order("updated_at", { ascending: false });

  if (filters?.category) {
    query = query.eq("category", filters.category);
  }

  if (filters?.tcmProperty) {
    query = query.contains("tcm_properties", [filters.tcmProperty]);
  }

  if (filters?.onlyInStock) {
    query = query.gt("stock", 0);
  }

  const { data, error } = await query;
  if (error) {
    throw error;
  }

  return (data ?? []) as ProductRow[];
}

export async function getPublicPractitioners(): Promise<PractitionerRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("practitioners")
    .select("*")
    .eq("is_active", true)
    .order("updated_at", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as PractitionerRow[];
}

export async function getFeaturedProducts(limit = 4): Promise<ProductRow[]> {
  const products = await getStoreProducts({ onlyInStock: true });
  return products.slice(0, limit);
}

export async function getFeaturedPractitioners(
  limit = 3,
): Promise<PractitionerRow[]> {
  const practitioners = await getPublicPractitioners();
  return practitioners.slice(0, limit);
}

export async function getProducts(): Promise<ProductRow[]> {
  return getStoreProducts();
}

export async function fetchPractitioners(): Promise<PractitionerRow[]> {
  return getPublicPractitioners();
}

export async function getUserAppointments(): Promise<AppointmentRow[]> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return [];
  }

  const { data, error } = await supabase
    .from("appointments")
    .select("*")
    .eq("user_id", user.id)
    .order("start_time", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as AppointmentRow[];
}

export async function fetchAppointments(userId: string): Promise<AppointmentRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("appointments")
    .select("*")
    .eq("user_id", userId)
    .order("start_time", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as AppointmentRow[];
}

export async function getAdminProfiles(): Promise<ProfileRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as ProfileRow[];
}

export async function getAdminPractitioners(): Promise<PractitionerRow[]> {
  return getPublicPractitioners();
}

export async function getAdminInventory(): Promise<ProductRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("updated_at", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as ProductRow[];
}

export async function getAdminAppointments(): Promise<AppointmentRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("appointments")
    .select("*")
    .order("start_time", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as AppointmentRow[];
}

export async function getProfiles(): Promise<ProfileRow[]> {
  return getAdminProfiles();
}

export async function getAppointments(): Promise<AppointmentRow[]> {
  return getAdminAppointments();
}

export async function getPermissionsMatrix(): Promise<PermissionMatrixRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("permissions_matrix")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as PermissionMatrixRow[];
}

export async function getActivePaymentConfig(): Promise<PaymentConfigRow | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("payment_configs")
    .select("*")
    .eq("is_active", true)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return (data ?? null) as PaymentConfigRow | null;
}

export { APP_PERMISSIONS };
