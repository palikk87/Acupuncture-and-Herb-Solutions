import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { env } from "@/lib/env";
import type { AppRole } from "@/lib/types";

const PROTECTED_PREFIXES = ["/bookings", "/chat", "/admin", "/super-admin"];
const ADMIN_PREFIXES = ["/admin"];
const SUPER_ADMIN_PREFIXES = ["/super-admin"];

const roleHierarchy: Record<AppRole, number> = {
  standard_user: 1,
  admin: 2,
  super_admin: 3,
};

function requiredRole(pathname: string): AppRole | null {
  if (SUPER_ADMIN_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return "super_admin";
  }
  if (ADMIN_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return "admin";
  }
  if (PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return "standard_user";
  }
  return null;
}

function canAccess(role: AppRole, required: AppRole) {
  return roleHierarchy[role] >= roleHierarchy[required];
}

export async function proxy(request: NextRequest) {
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return NextResponse.next();
  }

  const required = requiredRole(request.nextUrl.pathname);
  if (!required) {
    return NextResponse.next();
  }

  const response = NextResponse.next();
  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        get(name) {
          return request.cookies.get(name)?.value;
        },
        set(name, value, options) {
          response.cookies.set(name, value, options);
        },
        remove(name, options) {
          response.cookies.set(name, "", { ...options, maxAge: 0 });
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(login);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle<{ role: AppRole }>();

  const role = profile?.role ?? "standard_user";
  if (!canAccess(role, required)) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};
