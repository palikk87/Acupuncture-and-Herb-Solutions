import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getSessionContext } from "@/lib/auth";

type LoginPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function normalizeNext(
  value: string | string[] | undefined,
  fallback = "/",
): string {
  if (typeof value !== "string" || !value.startsWith("/")) {
    return fallback;
  }
  return value;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const session = await getSessionContext();
  const resolvedSearch = await searchParams;
  const nextPath = normalizeNext(resolvedSearch.next, "/");

  if (session) {
    redirect(nextPath);
  }

  return (
    <section className="page-stack">
      <article className="panel">
        <h1>Welcome Back</h1>
        <p className="muted">
          Sign in to access personalized consultations, booking history, and
          role-based management tools.
        </p>
      </article>

      <AuthForm redirectTo={nextPath} />

      <p className="muted">
        By continuing, you agree this platform provides wellness education and
        coordination support, not emergency medical care.
      </p>

      <Link href="/" className="text-link">
        Return to home
      </Link>
    </section>
  );
}
