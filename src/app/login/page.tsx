import Link from "next/link";

export default function LoginPage() {
  return (
    <section className="page">
      <h1>Sign In</h1>
      <p>
        Authentication is handled by Supabase. Connect your Supabase project
        and wire your preferred auth UI (email/password, magic links, or OAuth)
        to start signing users in.
      </p>
      <ol className="stack">
        <li>Create a Supabase project and set environment variables.</li>
        <li>Enable desired auth providers from Supabase Auth settings.</li>
        <li>
          Add your custom login UI or link to a hosted flow from this page.
        </li>
      </ol>
      <p>
        After login, users can access role-based navigation automatically using
        data from the <code>profiles</code> table.
      </p>
      <Link href="/" className="button secondary">
        Return to landing page
      </Link>
    </section>
  );
}
