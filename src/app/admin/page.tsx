import { requireRole } from "@/lib/auth";
import {
  getActivePaymentConfig,
  getAdminAppointments,
  getAdminInventory,
  getAdminPractitioners,
  getAdminProfiles,
} from "@/lib/data";
import { AdminDashboardClient } from "@/components/admin-dashboard-client";

export default async function AdminPage() {
  const session = await requireRole(["admin", "super_admin"]);

  const [users, practitioners, products, appointments, financeConfig] = await Promise.all([
    getAdminProfiles(),
    getAdminPractitioners(),
    getAdminInventory(),
    getAdminAppointments(),
    getActivePaymentConfig(),
  ]);

  return (
    <section className="page-stack">
      <div className="panel">
        <h1>Management Dashboard</h1>
        <p>
          Centralized controls for users, practitioners, inventory, and Calendly
          synchronized appointments.
        </p>
      </div>

      <div className="grid-two">
        <article className="panel">
          <h2>User & Practitioner Management</h2>
          <p>Users: {users.length}</p>
          <p>Practitioners: {practitioners.length}</p>
        </article>

        <article className="panel">
          <h2>Inventory Control</h2>
          <p>Products: {products.length}</p>
          <p>Low stock items: {products.filter((entry) => entry.stock <= 5).length}</p>
        </article>
      </div>

      <article className="panel">
        <h2>Master Schedule</h2>
        {appointments.length === 0 ? (
          <p>No appointments synced yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Invitee</th>
                <th>Start</th>
                <th>Status</th>
                <th>Calendly Event</th>
              </tr>
            </thead>
            <tbody>
              {appointments.slice(0, 15).map((appointment) => (
                <tr key={appointment.id}>
                  <td>{appointment.invitee_email}</td>
                  <td>{new Date(appointment.start_time).toLocaleString()}</td>
                  <td>{appointment.status}</td>
                  <td>
                    {appointment.calendly_event_uri ? (
                      <a href={appointment.calendly_event_uri} target="_blank" rel="noreferrer">
                        Open
                      </a>
                    ) : (
                      "N/A"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </article>

      <article className="panel">
        <h2>Management Actions</h2>
        <p className="muted">
          Add new products and practitioners directly from the dashboard. Finance
          updates are limited to super admins.
        </p>
        <AdminDashboardClient
          initialFinanceConfig={
            financeConfig
              ? {
                  gateway: financeConfig.gateway,
                  merchant_id: financeConfig.merchant_id,
                  tax_rate: financeConfig.tax_rate,
                  mode: financeConfig.mode,
                  is_active: financeConfig.is_active,
                }
              : null
          }
          canConfigureFinance={session.role === "super_admin"}
        />
      </article>
    </section>
  );
}
