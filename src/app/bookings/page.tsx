import Link from "next/link";
import { requireSessionContext } from "@/lib/auth";
import { getUserAppointments, getPublicPractitioners } from "@/lib/data";
import { CalendlyEmbed } from "@/components/calendly-embed";

type BookingsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function BookingsPage({ searchParams }: BookingsPageProps) {
  await requireSessionContext();
  const resolvedSearch = await searchParams;
  const practitionerIdRaw = resolvedSearch.practitionerId;
  const practitionerId =
    typeof practitionerIdRaw === "string" ? practitionerIdRaw : undefined;

  const [appointments, practitioners] = await Promise.all([
    getUserAppointments(),
    getPublicPractitioners(),
  ]);

  const selectedPractitioner =
    practitioners.find((entry) => entry.id === practitionerId) ??
    practitioners[0] ??
    null;

  return (
    <section className="page">
      <div className="card stack">
        <h1>Your Booking Center</h1>
        <p className="muted">
          Select a practitioner and book with embedded Calendly. Confirmed
          events are synchronized into Supabase appointments through webhooks.
        </p>
      </div>

      <div className="card stack">
        <h2>Practitioners</h2>
        <div className="row">
          {practitioners.map((practitioner) => (
            <Link
              className="tag"
              href={`/bookings?practitionerId=${practitioner.id}`}
              key={practitioner.id}
            >
              {practitioner.name}
            </Link>
          ))}
        </div>
      </div>

      <CalendlyEmbed
        eventTypeUrl={selectedPractitioner?.calendly_event_type_uri ?? null}
        fallbackLabel={selectedPractitioner?.name ?? "practitioner"}
      />

      <div className="card stack">
        <h2>Your Synced Appointments</h2>
        {appointments.length === 0 ? (
          <p className="muted">No appointments synced yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Status</th>
                <th>Invitee</th>
                <th>Calendly Event</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((appointment) => (
                <tr key={appointment.id}>
                  <td>{new Date(appointment.start_time).toLocaleString()}</td>
                  <td>{appointment.status}</td>
                  <td>{appointment.invitee_email}</td>
                  <td>
                    {appointment.calendly_event_uri ? (
                      <a
                        href={appointment.calendly_event_uri}
                        target="_blank"
                        rel="noreferrer"
                      >
                        View
                      </a>
                    ) : (
                      <span className="muted">N/A</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
