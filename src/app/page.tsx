import Link from "next/link";
import { getSessionContext } from "@/lib/auth";
import { getFeaturedPractitioners, getFeaturedProducts } from "@/lib/data";
import { ChatConsole } from "@/components/chat-console";

export default async function HomePage() {
  const [profile, products, practitioners] = await Promise.all([
    getSessionContext(),
    getFeaturedProducts(4),
    getFeaturedPractitioners(3),
  ]);

  return (
    <section className="page-stack">
      <div className="panel hero">
        <span className="badge">Traditional Chinese Medicine Platform</span>
        <h1>Acupuncture and Herb Solutions</h1>
        <p>
          Receive grounded herbal and practitioner guidance, browse products,
          and book care sessions through integrated Calendly scheduling.
        </p>
        <div className="hero-actions">
          <Link href="/store" className="btn btn-primary">
            Explore Store
          </Link>
          <Link href="/bookings" className="btn btn-secondary">
            Book a Practitioner
          </Link>
        </div>
        {!profile && (
          <p className="hint">
            You can browse recommendations publicly; sign in to save AI
            consultations and manage bookings.
          </p>
        )}
      </div>

      <ChatConsole />

      <div className="grid-two">
        <article className="panel">
          <h2>Recommended Herbs</h2>
          <ul className="list">
            {products.map((product) => (
              <li key={product.id} className="list-item">
                <div>
                  <h3>{product.name}</h3>
                  <p>{product.description}</p>
                </div>
                <strong>${(product.price_cents / 100).toFixed(2)}</strong>
              </li>
            ))}
          </ul>
        </article>

        <article className="panel">
          <h2>Featured Practitioners</h2>
          <ul className="list">
            {practitioners.map((practitioner) => (
              <li key={practitioner.id} className="list-item">
                <div>
                  <h3>{practitioner.name}</h3>
                  <p>{practitioner.specialty}</p>
                </div>
                <Link href="/bookings" className="text-link">
                  View availability
                </Link>
              </li>
            ))}
          </ul>
        </article>
      </div>
    </section>
  );
}
