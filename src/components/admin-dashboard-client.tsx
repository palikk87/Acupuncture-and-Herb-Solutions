"use client";

import { useMemo, useState } from "react";

type ProductPayload = {
  name: string;
  description: string;
  category: string;
  tcm_properties: string[];
  price_cents: number;
  sku: string;
  stock: number;
  is_active: boolean;
};

type PractitionerPayload = {
  name: string;
  specialty: string;
  bio: string | null;
  calendly_user_uri: string | null;
  calendly_event_type_uri: string | null;
  languages: string[];
  is_active: boolean;
};

type FinancePayload = {
  gateway: "stripe" | "paypal" | "square" | "other";
  merchant_id: string;
  tax_rate: number;
  mode: string;
  is_active: boolean;
};

type AdminDashboardClientProps = {
  initialFinanceConfig: {
    gateway: "stripe" | "paypal" | "square" | "other";
    merchant_id: string;
    tax_rate: number;
    mode: string;
    is_active: boolean;
  } | null;
  canConfigureFinance: boolean;
};

function splitCsv(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function AdminDashboardClient({
  initialFinanceConfig,
  canConfigureFinance,
}: AdminDashboardClientProps) {
  const [productForm, setProductForm] = useState({
    name: "",
    description: "",
    category: "",
    tcmPropertiesCsv: "",
    priceDollars: "",
    sku: "",
    stock: "",
    isActive: true,
  });
  const [practitionerForm, setPractitionerForm] = useState({
    name: "",
    specialty: "",
    bio: "",
    calendlyUserUri: "",
    calendlyEventTypeUri: "",
    languagesCsv: "",
    isActive: true,
  });
  const [financeForm, setFinanceForm] = useState({
    gateway: initialFinanceConfig?.gateway ?? "stripe",
    merchantId: initialFinanceConfig?.merchant_id ?? "",
    taxRate: String(initialFinanceConfig?.tax_rate ?? 0),
    mode: initialFinanceConfig?.mode ?? "test",
    isActive: initialFinanceConfig?.is_active ?? true,
  });

  const [submittingProduct, setSubmittingProduct] = useState(false);
  const [submittingPractitioner, setSubmittingPractitioner] = useState(false);
  const [submittingFinance, setSubmittingFinance] = useState(false);

  const [productMessage, setProductMessage] = useState<string | null>(null);
  const [practitionerMessage, setPractitionerMessage] = useState<string | null>(null);
  const [financeMessage, setFinanceMessage] = useState<string | null>(null);

  const [productError, setProductError] = useState<string | null>(null);
  const [practitionerError, setPractitionerError] = useState<string | null>(null);
  const [financeError, setFinanceError] = useState<string | null>(null);

  const financeStatus = useMemo(() => {
    if (!initialFinanceConfig) {
      return "No saved config";
    }
    return `${initialFinanceConfig.gateway} (${initialFinanceConfig.mode})`;
  }, [initialFinanceConfig]);

  async function createProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmittingProduct(true);
    setProductError(null);
    setProductMessage(null);

    const price = Number.parseFloat(productForm.priceDollars);
    const stock = Number.parseInt(productForm.stock, 10);
    if (Number.isNaN(price) || price < 0) {
      setProductError("Price must be a non-negative number.");
      setSubmittingProduct(false);
      return;
    }
    if (Number.isNaN(stock) || stock < 0) {
      setProductError("Stock must be a non-negative integer.");
      setSubmittingProduct(false);
      return;
    }

    const payload: ProductPayload = {
      name: productForm.name.trim(),
      description: productForm.description.trim(),
      category: productForm.category.trim(),
      tcm_properties: splitCsv(productForm.tcmPropertiesCsv),
      price_cents: Math.round(price * 100),
      sku: productForm.sku.trim(),
      stock,
      is_active: productForm.isActive,
    };

    const response = await fetch("/api/admin/products", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    const body = (await response.json().catch(() => null)) as
      | { error?: string; details?: unknown }
      | null;

    if (!response.ok) {
      setProductError(body?.error ?? "Unable to create product.");
      setSubmittingProduct(false);
      return;
    }

    setProductMessage("Product created. Refresh to see updated totals.");
    setProductForm({
      name: "",
      description: "",
      category: "",
      tcmPropertiesCsv: "",
      priceDollars: "",
      sku: "",
      stock: "",
      isActive: true,
    });
    setSubmittingProduct(false);
  }

  async function createPractitioner(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmittingPractitioner(true);
    setPractitionerError(null);
    setPractitionerMessage(null);

    const payload: PractitionerPayload = {
      name: practitionerForm.name.trim(),
      specialty: practitionerForm.specialty.trim(),
      bio: practitionerForm.bio.trim() || null,
      calendly_user_uri: practitionerForm.calendlyUserUri.trim() || null,
      calendly_event_type_uri:
        practitionerForm.calendlyEventTypeUri.trim() || null,
      languages: splitCsv(practitionerForm.languagesCsv),
      is_active: practitionerForm.isActive,
    };

    const response = await fetch("/api/admin/practitioners", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    const body = (await response.json().catch(() => null)) as
      | { error?: string; details?: unknown }
      | null;

    if (!response.ok) {
      setPractitionerError(body?.error ?? "Unable to create practitioner.");
      setSubmittingPractitioner(false);
      return;
    }

    setPractitionerMessage("Practitioner created. Refresh to see updated totals.");
    setPractitionerForm({
      name: "",
      specialty: "",
      bio: "",
      calendlyUserUri: "",
      calendlyEventTypeUri: "",
      languagesCsv: "",
      isActive: true,
    });
    setSubmittingPractitioner(false);
  }

  async function updateFinanceConfig(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmittingFinance(true);
    setFinanceError(null);
    setFinanceMessage(null);

    if (!canConfigureFinance) {
      setFinanceError("Your role cannot update finance settings.");
      setSubmittingFinance(false);
      return;
    }

    const taxRate = Number.parseFloat(financeForm.taxRate);
    if (Number.isNaN(taxRate) || taxRate < 0 || taxRate > 100) {
      setFinanceError("Tax rate must be between 0 and 100.");
      setSubmittingFinance(false);
      return;
    }

    const payload: FinancePayload = {
      gateway: financeForm.gateway,
      merchant_id: financeForm.merchantId.trim(),
      tax_rate: taxRate,
      mode: financeForm.mode.trim(),
      is_active: financeForm.isActive,
    };

    const response = await fetch("/api/admin/finance/config", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    const body = (await response.json().catch(() => null)) as
      | { error?: string; details?: unknown }
      | null;

    if (!response.ok) {
      setFinanceError(body?.error ?? "Unable to update finance config.");
      setSubmittingFinance(false);
      return;
    }

    setFinanceMessage("Finance config updated.");
    setSubmittingFinance(false);
  }

  return (
    <div className="grid-two">
      <article className="panel stack-md">
        <h2>Add Product</h2>
        <form className="form-grid" onSubmit={createProduct}>
          <label>
            Name
            <input
              required
              value={productForm.name}
              onChange={(event) =>
                setProductForm((current) => ({
                  ...current,
                  name: event.target.value,
                }))
              }
            />
          </label>
          <label>
            Description
            <textarea
              required
              rows={4}
              value={productForm.description}
              onChange={(event) =>
                setProductForm((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
            />
          </label>
          <label>
            Category
            <input
              required
              value={productForm.category}
              onChange={(event) =>
                setProductForm((current) => ({
                  ...current,
                  category: event.target.value,
                }))
              }
            />
          </label>
          <label>
            TCM properties (comma-separated)
            <input
              value={productForm.tcmPropertiesCsv}
              onChange={(event) =>
                setProductForm((current) => ({
                  ...current,
                  tcmPropertiesCsv: event.target.value,
                }))
              }
              placeholder="warming, digestive, calming"
            />
          </label>
          <label>
            Price (USD)
            <input
              required
              value={productForm.priceDollars}
              onChange={(event) =>
                setProductForm((current) => ({
                  ...current,
                  priceDollars: event.target.value,
                }))
              }
              placeholder="29.99"
              inputMode="decimal"
            />
          </label>
          <label>
            SKU
            <input
              required
              value={productForm.sku}
              onChange={(event) =>
                setProductForm((current) => ({
                  ...current,
                  sku: event.target.value,
                }))
              }
              placeholder="HERB-001"
            />
          </label>
          <label>
            Stock
            <input
              required
              value={productForm.stock}
              onChange={(event) =>
                setProductForm((current) => ({
                  ...current,
                  stock: event.target.value,
                }))
              }
              placeholder="100"
              inputMode="numeric"
            />
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={productForm.isActive}
              onChange={(event) =>
                setProductForm((current) => ({
                  ...current,
                  isActive: event.target.checked,
                }))
              }
            />
            Active
          </label>
          <button type="submit" disabled={submittingProduct}>
            {submittingProduct ? "Creating..." : "Create Product"}
          </button>
        </form>
        {productError ? <p className="error-text">{productError}</p> : null}
        {productMessage ? <p className="muted">{productMessage}</p> : null}
      </article>

      <article className="panel stack-md">
        <h2>Add Practitioner</h2>
        <form className="form-grid" onSubmit={createPractitioner}>
          <label>
            Full name
            <input
              required
              value={practitionerForm.name}
              onChange={(event) =>
                setPractitionerForm((current) => ({
                  ...current,
                  name: event.target.value,
                }))
              }
            />
          </label>
          <label>
            Specialty
            <input
              required
              value={practitionerForm.specialty}
              onChange={(event) =>
                setPractitionerForm((current) => ({
                  ...current,
                  specialty: event.target.value,
                }))
              }
              placeholder="Stress and sleep support"
            />
          </label>
          <label>
            Bio
            <textarea
              rows={4}
              value={practitionerForm.bio}
              onChange={(event) =>
                setPractitionerForm((current) => ({
                  ...current,
                  bio: event.target.value,
                }))
              }
            />
          </label>
          <label>
            Languages (comma-separated)
            <input
              value={practitionerForm.languagesCsv}
              onChange={(event) =>
                setPractitionerForm((current) => ({
                  ...current,
                  languagesCsv: event.target.value,
                }))
              }
              placeholder="English, Mandarin"
            />
          </label>
          <label>
            Calendly user URI
            <input
              value={practitionerForm.calendlyUserUri}
              onChange={(event) =>
                setPractitionerForm((current) => ({
                  ...current,
                  calendlyUserUri: event.target.value,
                }))
              }
              placeholder="https://api.calendly.com/users/..."
            />
          </label>
          <label>
            Calendly event type URL
            <input
              value={practitionerForm.calendlyEventTypeUri}
              onChange={(event) =>
                setPractitionerForm((current) => ({
                  ...current,
                  calendlyEventTypeUri: event.target.value,
                }))
              }
              placeholder="https://calendly.com/..."
            />
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={practitionerForm.isActive}
              onChange={(event) =>
                setPractitionerForm((current) => ({
                  ...current,
                  isActive: event.target.checked,
                }))
              }
            />
            Active
          </label>
          <button type="submit" disabled={submittingPractitioner}>
            {submittingPractitioner ? "Creating..." : "Create Practitioner"}
          </button>
        </form>
        {practitionerError ? (
          <p className="error-text">{practitionerError}</p>
        ) : null}
        {practitionerMessage ? <p className="muted">{practitionerMessage}</p> : null}
      </article>

      <article className="panel stack-md">
        <h2>Finance Config</h2>
        <p className="muted">Current snapshot: {financeStatus}</p>
        <form className="form-grid" onSubmit={updateFinanceConfig}>
          <label>
            Gateway
            <select
              value={financeForm.gateway}
              onChange={(event) =>
                setFinanceForm((current) => ({
                  ...current,
                  gateway: event.target.value as FinancePayload["gateway"],
                }))
              }
            >
              <option value="stripe">stripe</option>
              <option value="paypal">paypal</option>
              <option value="square">square</option>
              <option value="other">other</option>
            </select>
          </label>
          <label>
            Merchant ID
            <input
              required
              value={financeForm.merchantId}
              onChange={(event) =>
                setFinanceForm((current) => ({
                  ...current,
                  merchantId: event.target.value,
                }))
              }
            />
          </label>
          <label>
            Tax rate (%)
            <input
              required
              value={financeForm.taxRate}
              onChange={(event) =>
                setFinanceForm((current) => ({
                  ...current,
                  taxRate: event.target.value,
                }))
              }
              inputMode="decimal"
            />
          </label>
          <label>
            Mode
            <input
              required
              value={financeForm.mode}
              onChange={(event) =>
                setFinanceForm((current) => ({
                  ...current,
                  mode: event.target.value,
                }))
              }
            />
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={financeForm.isActive}
              onChange={(event) =>
                setFinanceForm((current) => ({
                  ...current,
                  isActive: event.target.checked,
                }))
              }
            />
            Active
          </label>
          <button type="submit" disabled={!canConfigureFinance || submittingFinance}>
            {submittingFinance ? "Saving..." : "Save Finance Config"}
          </button>
        </form>
        {!canConfigureFinance ? (
          <p className="muted">
            You can view finance settings but only super admin can update them.
          </p>
        ) : null}
        {financeError ? <p className="error-text">{financeError}</p> : null}
        {financeMessage ? <p className="muted">{financeMessage}</p> : null}
      </article>
    </div>
  );
}
