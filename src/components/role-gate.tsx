import type { AppRole } from "@/lib/types";
import type { ReactNode } from "react";

type RoleGateProps = {
  role: AppRole;
  allow: AppRole[];
  children: ReactNode;
  fallback?: ReactNode;
};

export function RoleGate({ role, allow, children, fallback = null }: RoleGateProps) {
  if (!allow.includes(role)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
