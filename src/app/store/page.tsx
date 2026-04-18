import { getProducts } from "@/lib/data";

export default async function StorePage() {
  const products = await getProducts();

  return (
    <section className="page-stack">
      <article className="panel">
      <h1>TCM Herb Store</h1>
      <p className="muted">
        Product inventory and metadata are loaded from Supabase and filtered by
        Traditional Chinese Medicine properties.
      </p>
      </article>
      {products.length === 0 ? (
        <article className="panel">
          <p className="muted">No products yet. Add inventory from admin.</p>
        </article>
      ) : (
        <div className="cards">
          {products.map((product) => (
            <article className="panel stack" key={product.id}>
              <h3>{product.name}</h3>
              <p>{product.description}</p>
              <p>
                Price: <strong>${(product.price_cents / 100).toFixed(2)}</strong>
              </p>
              <p>Stock: {product.stock}</p>
              <p className="chip">
                {product.tcm_properties.join(", ") || "General wellness"}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
