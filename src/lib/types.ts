export const APP_ROLES = ["standard_user", "admin", "super_admin"] as const;
export type AppRole = (typeof APP_ROLES)[number];
export type Role = AppRole;

export type PermissionKey =
  | "manage_users"
  | "manage_inventory"
  | "manage_schedule"
  | "manage_finance"
  | "manage_environment";

export type PermissionDefinition = {
  key: PermissionKey;
  label: string;
  description: string;
};

export type ProfileRow = {
  id: string;
  email: string;
  full_name: string | null;
  role: AppRole;
  metadata: Record<string, unknown> | null;
  permissions: PermissionKey[] | null;
  created_at: string;
  updated_at: string;
};

export type ProductRow = {
  id: string;
  name: string;
  description: string;
  category: string;
  tcm_properties: string[];
  price_cents: number;
  sku: string;
  stock: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type PractitionerRow = {
  id: string;
  profile_id: string | null;
  name: string;
  specialty: string;
  languages: string[];
  bio: string | null;
  calendly_user_uri: string | null;
  calendly_event_type_uri: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type AppointmentRow = {
  id: string;
  calendly_event_uri: string | null;
  calendly_invitee_uri: string | null;
  practitioner_id: string | null;
  user_id: string | null;
  invitee_email: string;
  start_time: string;
  end_time: string;
  timezone: string | null;
  status: string;
  payload: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type PermissionMatrixRow = {
  id: string;
  profile_id: string;
  permission: PermissionKey;
  enabled: boolean;
  created_at: string;
};

export type PaymentConfigRow = {
  id: string;
  gateway: "stripe" | "paypal" | "square" | "other";
  merchant_id: string;
  tax_rate: number;
  mode: string;
  is_active: boolean;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
};

export type RevenueSummary = {
  grossCents: number;
  transactionCount: number;
  byGateway: Record<string, number>;
};

export type Database = unknown;
