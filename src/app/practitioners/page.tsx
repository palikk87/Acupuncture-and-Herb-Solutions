import Link from "next/link";
import { getPublicPractitioners } from "@/lib/data";

export default async function PractitionersPage() {
  const practitioners = await getPublicPractitioners();

  return (
    <section className="page-stack">
      <article className="panel">
        <h1>Practitioners</h1>
        <p className="muted">
          Browse active practitioners and jump straight into booking their
          Calendly-powered availability.
        </p>
      </article>

      {practitioners.length === 0 ? (
        <article className="panel">
          <p className="muted">
            No practitioners are live yet. Admins can add them in the management
            dashboard.
          </p>
        </article>
      ) : (
        <div className="cards">
          {practitioners.map((practitioner) => (
            <article className="panel stack" key={practitioner.id}>
              <h2>{practitioner.name}</h2>
              <p>
                <strong>Specialty:</strong> {practitioner.specialty}
              </p>
              <p className="muted">{practitioner.bio ?? "Bio coming soon."}</p>
              {practitioner.languages.length > 0 ? (
                <p className="muted">
                  <strong>Languages:</strong> {practitioner.languages.join(", ")}
                </p>
              ) : null}
              <div>
                <Link
                  href={`/bookings?practitionerId=${practitioner.id}`}
                  className="btn btn-secondary"
                >
                  Book with {practitioner.name.split(" ")[0]}
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
