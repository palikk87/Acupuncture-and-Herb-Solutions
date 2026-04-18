import { requireRole } from "@/lib/auth";
import { APP_PERMISSIONS } from "@/lib/auth";
import { getActivePaymentConfig, getPermissionsMatrix } from "@/lib/data";

export default async function SuperAdminPage() {
  const session = await requireRole(["super_admin"]);
  const [matrix, paymentConfig] = await Promise.all([
    getPermissionsMatrix(),
    getActivePaymentConfig(),
  ]);

  return (
    <section className="page">
      <h1>Permissions Matrix & Environment Controls</h1>
      <p className="muted">
        Super admins can map delegated privileges for admins and configure
        runtime integrations without leaving the app.
      </p>

      <div className="card stack">
        <h2>Role Access Matrix</h2>
        <table className="matrix-table">
          <thead>
            <tr>
              <th>Capability</th>
              <th>Standard User</th>
              <th>Admin</th>
              <th>Super Admin</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>AI Chat + symptom guidance</td>
              <td>Yes</td>
              <td>Yes</td>
              <td>Yes</td>
            </tr>
            <tr>
              <td>Store and personal bookings</td>
              <td>Yes</td>
              <td>Yes</td>
              <td>Yes</td>
            </tr>
            <tr>
              <td>Management dashboard</td>
              <td>No</td>
              <td>Yes</td>
              <td>Yes</td>
            </tr>
            <tr>
              <td>Financial configuration</td>
              <td>No</td>
              <td>No (unless delegated)</td>
              <td>Yes</td>
            </tr>
            <tr>
              <td>GitHub/Supabase environment controls</td>
              <td>No</td>
              <td>No</td>
              <td>Yes</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="card stack">
        <h2>Delegated Admin Permissions</h2>
        {matrix.length === 0 ? (
          <p className="muted">No delegated permissions found.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Admin ID</th>
                <th>Permission</th>
                <th>Enabled</th>
              </tr>
            </thead>
            <tbody>
              {matrix.map((entry) => (
                <tr key={entry.id}>
                  <td>{entry.profile_id}</td>
                  <td>{entry.permission}</td>
                  <td>{entry.enabled ? "Yes" : "No"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card stack">
        <h2>Current Finance Configuration</h2>
        {paymentConfig ? (
          <p className="muted">
            Gateway: {paymentConfig.gateway} | Mode: {paymentConfig.mode} | Merchant:{" "}
            {paymentConfig.merchant_id}
          </p>
        ) : (
          <p className="muted">No payment config currently active.</p>
        )}
      </div>

      <div className="card stack">
        <h2>Operator Checklist</h2>
        <ul>
          {APP_PERMISSIONS.map((permission) => (
            <li key={permission.key}>
              <strong>{permission.label}:</strong> {permission.description}
            </li>
          ))}
          <li>Use /api/super-admin/environment to update GitHub/Supabase settings.</li>
          <li>
            Keep Supabase RLS enabled for all health and financial data tables.
          </li>
        </ul>
        <p className="muted">Signed in as: {session.email ?? "Unknown user"}</p>
      </div>
    </section>
  );
}
