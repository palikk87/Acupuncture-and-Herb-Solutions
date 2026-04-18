"use client";

import { useState } from "react";

type ChatResponse = {
  answer: string;
  productRecommendations: Array<{
    id: string;
    name: string;
    summary: string;
    priceCents: number;
    category: string;
    tcmProperties: string[];
  }>;
  practitionerRecommendations: Array<{
    id: string;
    fullName: string;
    specialty: string;
    calendlyEventTypeUrl: string | null;
  }>;
};

export function ChatConsole() {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<ChatResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/ai/consult", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ question: message }),
      });

      const payload = (await res.json()) as ChatResponse | { error: string };

      if (!res.ok) {
        setError("error" in payload ? payload.error : "Unable to process consultation.");
        return;
      }

      setResponse(payload as ChatResponse);
    } catch {
      setError("Network error while consulting AI.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="panel">
      <h2>AI Homeopathic Consultant</h2>
      <p className="muted">
        Describe symptoms to receive TCM guidance, herb suggestions, and practitioner referrals.
      </p>

      <form className="form-grid" onSubmit={onSubmit}>
        <label htmlFor="message">Symptoms or wellness goals</label>
        <textarea
          id="message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          required
          rows={4}
          placeholder="Example: insomnia, stress, digestive discomfort..."
        />
        <button type="submit" disabled={loading}>
          {loading ? "Analyzing..." : "Consult"}
        </button>
      </form>

      {error ? <p className="error-text">{error}</p> : null}

      {response ? (
        <div className="stack-md">
          <article className="card">
            <h3>Guidance</h3>
            <p>{response.answer}</p>
          </article>

          <article className="card">
            <h3>Recommended Herbs</h3>
            {response.productRecommendations.length === 0 ? (
              <p className="muted">No specific herb matches were found yet.</p>
            ) : (
              <ul>
                {response.productRecommendations.map((product) => (
                  <li key={product.id}>
                    <strong>{product.name}</strong> - $
                    {(product.priceCents / 100).toFixed(2)}
                    <div className="muted">{product.summary}</div>
                  </li>
                ))}
              </ul>
            )}
          </article>

          <article className="card">
            <h3>Recommended Practitioners</h3>
            {response.practitionerRecommendations.length === 0 ? (
              <p className="muted">No specialist match found yet.</p>
            ) : (
              <ul>
                {response.practitionerRecommendations.map((practitioner) => (
                  <li key={practitioner.id}>
                    <strong>{practitioner.fullName}</strong> - {practitioner.specialty}
                    {practitioner.calendlyEventTypeUrl ? (
                      <div>
                        <a
                          href={practitioner.calendlyEventTypeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-link"
                        >
                          Open booking link
                        </a>
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </article>
        </div>
      ) : null}
    </section>
  );
}
