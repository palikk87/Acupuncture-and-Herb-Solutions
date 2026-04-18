"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_NAME, ROLE_LABELS } from "@/lib/constants";
import type { Role } from "@/lib/types";
import { SignOutButton } from "@/components/sign-out-button";

type NavigationProps = {
  role?: Role | null;
};

const PUBLIC_LINKS = [
  { href: "/", label: "AI Consultant" },
  { href: "/store", label: "Store" },
  { href: "/practitioners", label: "Practitioners" },
];

export function Navigation({ role }: NavigationProps) {
  const pathname = usePathname();
  const canManage = role === "admin" || role === "super_admin";

  const links = [
    ...PUBLIC_LINKS,
    ...(role ? [{ href: "/chat", label: "My Consultations" }] : []),
    ...(role ? [{ href: "/bookings", label: "My Bookings" }] : []),
    ...(canManage ? [{ href: "/admin", label: "Management Dashboard" }] : []),
  ];

  return (
    <header className="top-nav">
      <div>
        <div className="brand">{APP_NAME}</div>
        <div className="nav-meta">TCM & Homeopathic Wellness</div>
      </div>
      <nav className="nav-links" aria-label="Primary navigation">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="nav-pill"
            aria-current={pathname === link.href ? "page" : undefined}
          >
            {link.label}
          </Link>
        ))}
      </nav>
      <div className="nav-meta">
        {role ? (
          <div className="nav-auth">
            <span>{ROLE_LABELS[role]}</span>
            <SignOutButton />
          </div>
        ) : (
          <Link href="/login" className="nav-pill">
            Sign In
          </Link>
        )}
      </div>
    </header>
  );
}
