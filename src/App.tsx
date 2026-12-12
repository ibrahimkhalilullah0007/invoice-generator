import { useEffect, useMemo, useState } from "react";

type LineItem = {
  id: string;
  description: string;
  quantity: number;
  rate: number;
};

type InvoiceForm = {
  businessName: string;
  businessEmail: string;
  businessAddress: string;
  clientName: string;
  clientEmail: string;
  clientAddress: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  currency: string;
  taxRate: number;
  discountRate: number;
  notes: string;
  items: LineItem[];
};

type SavedInvoice = {
  id: string;
  savedAt: string;
  form: InvoiceForm;
  total: number;
};

const STORAGE_KEY = "invoiceGeneratorSavedInvoices";

function makeId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function todayValue(): string {
  return new Date().toISOString().slice(0, 10);
}

function plusDaysValue(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function formatDate(value: string): string {
  if (!value) return "Not set";
  const date = new Date(value + "T00:00:00");
  if (Number.isNaN(date.getTime())) return "Not set";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatMoney(amount: number, currency: string): string {
  return currency + amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

const sampleForm: InvoiceForm = {
  businessName: "North Studio Sample",
  businessEmail: "hello@example.com",
  businessAddress: "12 Sample Road, Dhaka",
  clientName: "Bright Retail Sample",
  clientEmail: "accounts@example.com",
  clientAddress: "48 Market Street, Cumilla",
  invoiceNumber: "INV 1001",
  issueDate: todayValue(),
  dueDate: plusDaysValue(14),
  currency: "$",
  taxRate: 5,
  discountRate: 10,
  notes: "Thank you for your business. Payment is due within fourteen days.",
  items: [
    { id: "sample1", description: "Website design service", quantity: 1, rate: 450 },
    { id: "sample2", description: "Search engine optimisation review", quantity: 2, rate: 120 },
    { id: "sample3", description: "Content writing support", quantity: 4, rate: 35 },
  ],
};

const blankForm: InvoiceForm = {
  businessName: "",
  businessEmail: "",
  businessAddress: "",
  clientName: "",
  clientEmail: "",
  clientAddress: "",
  invoiceNumber: "INV 1002",
  issueDate: todayValue(),
  dueDate: plusDaysValue(14),
  currency: "$",
  taxRate: 0,
  discountRate: 0,
  notes: "",
  items: [{ id: "first", description: "", quantity: 1, rate: 0 }],
};

function loadSaved(): SavedInvoice[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedInvoice[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [form, setForm] = useState<InvoiceForm>(sampleForm);
  const [saved, setSaved] = useState<SavedInvoice[]>(() => loadSaved());
  const [errors, setErrors] = useState<string[]>([]);
  const [message, setMessage] = useState<string>("Sample data is loaded so you can explore every feature right away.");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  }, [saved]);

  const totals = useMemo(() => {
    const subtotal = form.items.reduce(
      (sum, item) => sum + Math.max(0, item.quantity) * Math.max(0, item.rate),
      0
    );
    const discount = subtotal * (Math.min(100, Math.max(0, form.discountRate)) / 100);
    const taxable = subtotal - discount;
    const tax = taxable * (Math.max(0, form.taxRate) / 100);
    return { subtotal, discount, taxable, tax, total: taxable + tax };
  }, [form]);

  function updateField<K extends keyof InvoiceForm>(key: K, value: InvoiceForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function updateItem(id: string, patch: Partial<LineItem>) {
    setForm((current) => ({
      ...current,
      items: current.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  }

  function addItem() {
    setForm((current) => ({
      ...current,
      items: [...current.items, { id: makeId(), description: "", quantity: 1, rate: 0 }],
    }));
  }

  function removeItem(id: string) {
    setForm((current) => ({
      ...current,
      items: current.items.length > 1 ? current.items.filter((item) => item.id !== id) : current.items,
    }));
  }

  function validate(): string[] {
    const problems: string[] = [];
    if (!form.businessName.trim()) problems.push("Add your business name.");
    if (!form.clientName.trim()) problems.push("Add the client name.");
    if (!form.invoiceNumber.trim()) problems.push("Add an invoice number.");
    if (form.businessEmail && !form.businessEmail.includes("@")) {
      problems.push("Check the business email address.");
    }
    if (form.clientEmail && !form.clientEmail.includes("@")) {
      problems.push("Check the client email address.");
    }
    if (form.items.length === 0) problems.push("Add at least one line item.");
    form.items.forEach((item, index) => {
      if (!item.description.trim()) problems.push("Describe line item " + String(index + 1) + ".");
      if (item.quantity <= 0) problems.push("Quantity must be above zero on line item " + String(index + 1) + ".");
      if (item.rate < 0) problems.push("Rate cannot be below zero on line item " + String(index + 1) + ".");
    });
    if (form.taxRate < 0) problems.push("Tax rate cannot be below zero.");
    if (form.discountRate < 0 || form.discountRate > 100) {
      problems.push("Discount must sit between zero and one hundred percent.");
    }
    return problems;
  }

  function saveInvoice() {
    const problems = validate();
    setErrors(problems);
    if (problems.length > 0) {
      setMessage("Please fix the points listed below, then save again.");
      return;
    }
    const entry: SavedInvoice = {
      id: makeId(),
      savedAt: new Date().toISOString(),
      form: JSON.parse(JSON.stringify(form)) as InvoiceForm,
      total: totals.total,
    };
    setSaved((current) => [entry, ...current]);
    setMessage("Invoice saved in this browser. You can load it again from the saved list.");
  }

  function loadInvoice(entry: SavedInvoice) {
    setForm(JSON.parse(JSON.stringify(entry.form)) as InvoiceForm);
    setErrors([]);
    setMessage("Saved invoice loaded into the editor.");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function deleteInvoice(id: string) {
    setSaved((current) => current.filter((entry) => entry.id !== id));
    setMessage("Saved invoice deleted from this browser.");
  }

  function printInvoice() {
    const problems = validate();
    setErrors(problems);
    if (problems.length > 0) {
      setMessage("Please fix the points listed below before printing.");
      return;
    }
    window.print();
  }

  return (
    <div className="page">
      <header className="hero noPrint">
        <div>
          <p className="eyebrow">Portfolio project by Ibrahim Khalil Ullah</p>
          <h1>Invoice Generator</h1>
          <p className="lead">
            Build a clean invoice in minutes. Add your details, list the work,
            set tax and discount, then print a polished document for your client.
          </p>
          <p className="sampleNote">Sample data only. No real client or business is shown here.</p>
        </div>
        <div className="heroCard">
          <span>Total due</span>
          <strong>{formatMoney(totals.total, form.currency)}</strong>
          <small>{form.items.length} line items included</small>
        </div>
      </header>

      <p className="status noPrint" role="status">{message}</p>

      {errors.length > 0 && (
        <section className="errorBox noPrint" aria-label="Validation messages">
          <h2>Please check these points</h2>
          <ol>
            {errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ol>
        </section>
      )}

      <main className="layout">
        <section className="panel editor noPrint">
          <div className="panelHead">
            <h2>Invoice details</h2>
            <div className="actions">
              <button type="button" className="ghost" onClick={() => { setForm(sampleForm); setErrors([]); setMessage("Sample invoice loaded again."); }}>
                Load sample
              </button>
              <button type="button" className="ghost" onClick={() => { setForm(blankForm); setErrors([]); setMessage("Blank invoice ready. Add your own details."); }}>
                Start blank
              </button>
            </div>
          </div>

          <h3>Your business</h3>
          <div className="grid2">
            <label>Business name
              <input value={form.businessName} onChange={(e) => updateField("businessName", e.target.value)} placeholder="Your business name" />
            </label>
            <label>Business email
              <input value={form.businessEmail} onChange={(e) => updateField("businessEmail", e.target.value)} placeholder="you@example.com" />
            </label>
          </div>
          <label>Business address
            <input value={form.businessAddress} onChange={(e) => updateField("businessAddress", e.target.value)} placeholder="Street, city" />
          </label>

          <h3>Client</h3>
          <div className="grid2">
            <label>Client name
              <input value={form.clientName} onChange={(e) => updateField("clientName", e.target.value)} placeholder="Client name" />
            </label>
            <label>Client email
              <input value={form.clientEmail} onChange={(e) => updateField("clientEmail", e.target.value)} placeholder="client@example.com" />
            </label>
          </div>
          <label>Client address
            <input value={form.clientAddress} onChange={(e) => updateField("clientAddress", e.target.value)} placeholder="Street, city" />
          </label>

          <h3>Dates and currency</h3>
          <div className="grid3">
            <label>Invoice number
              <input value={form.invoiceNumber} onChange={(e) => updateField("invoiceNumber", e.target.value)} />
            </label>
            <label>Issue date
              <input type="date" value={form.issueDate} onChange={(e) => updateField("issueDate", e.target.value)} />
            </label>
            <label>Due date
              <input type="date" value={form.dueDate} onChange={(e) => updateField("dueDate", e.target.value)} />
            </label>
          </div>
          <div className="grid3">
            <label>Currency symbol
              <select value={form.currency} onChange={(e) => updateField("currency", e.target.value)}>
                <option value="$">Dollar sign</option>
                <option value="£">Pound sign</option>
                <option value="€">Euro sign</option>
                <option value="Tk ">Taka</option>
              </select>
            </label>
            <label>Tax percent
              <input type="number" min="0" step="0.5" value={form.taxRate} onChange={(e) => updateField("taxRate", Number(e.target.value))} />
            </label>
            <label>Discount percent
              <input type="number" min="0" max="100" step="0.5" value={form.discountRate} onChange={(e) => updateField("discountRate", Number(e.target.value))} />
            </label>
          </div>

          <div className="panelHead">
            <h3>Line items</h3>
            <button type="button" className="primary small" onClick={addItem}>Add row</button>
          </div>
          <div className="items">
            {form.items.map((item, index) => (
              <div className="itemRow" key={item.id}>
                <label className="grow">Description {index + 1}
                  <input value={item.description} onChange={(e) => updateItem(item.id, { description: e.target.value })} placeholder="Describe the work" />
                </label>
                <label>Quantity
                  <input type="number" min="0" step="1" value={item.quantity} onChange={(e) => updateItem(item.id, { quantity: Number(e.target.value) })} />
                </label>
                <label>Rate
                  <input type="number" min="0" step="0.01" value={item.rate} onChange={(e) => updateItem(item.id, { rate: Number(e.target.value) })} />
                </label>
                <div className="lineTotal">
                  <span>Amount</span>
                  <strong>{formatMoney(Math.max(0, item.quantity) * Math.max(0, item.rate), form.currency)}</strong>
                </div>
                <button type="button" className="danger" onClick={() => removeItem(item.id)} disabled={form.items.length === 1}>
                  Remove
                </button>
              </div>
            ))}
          </div>

          <label>Notes for the client
            <textarea rows={3} value={form.notes} onChange={(e) => updateField("notes", e.target.value)} placeholder="Payment terms or a short thank you note" />
          </label>

          <div className="actions big">
            <button type="button" className="primary" onClick={saveInvoice}>Save invoice</button>
            <button type="button" className="secondary" onClick={printInvoice}>Print invoice</button>
          </div>
          <p className="hint">Saved invoices stay in this browser through local storage. Nothing is sent to a server.</p>
        </section>

        <section className="previewWrap">
          <article className="invoiceDoc" aria-label="Invoice preview">
            <div className="docTop">
              <div>
                <p className="docLabel">Invoice</p>
                <h2>{form.businessName || "Your business name"}</h2>
                <p>{form.businessAddress || "Your address"}</p>
                <p>{form.businessEmail || "Your email"}</p>
              </div>
              <div className="docMeta">
                <p><span>Number</span><strong>{form.invoiceNumber || "Not set"}</strong></p>
                <p><span>Issued</span><strong>{formatDate(form.issueDate)}</strong></p>
                <p><span>Due</span><strong>{formatDate(form.dueDate)}</strong></p>
              </div>
            </div>
            <div className="billTo">
              <span>Billed to</span>
              <strong>{form.clientName || "Client name"}</strong>
              <p>{form.clientAddress || "Client address"}</p>
              <p>{form.clientEmail || "Client email"}</p>
            </div>
            <table>
              <thead>
                <tr><th>Description</th><th>Quantity</th><th>Rate</th><th>Amount</th></tr>
              </thead>
              <tbody>
                {form.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.description || "Untitled work"}</td>
                    <td>{item.quantity}</td>
                    <td>{formatMoney(item.rate, form.currency)}</td>
                    <td>{formatMoney(Math.max(0, item.quantity) * Math.max(0, item.rate), form.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="totals">
              <p><span>Subtotal</span><strong>{formatMoney(totals.subtotal, form.currency)}</strong></p>
              <p><span>Discount at {form.discountRate} percent</span><strong>{formatMoney(totals.discount, form.currency)}</strong></p>
              <p><span>Tax at {form.taxRate} percent</span><strong>{formatMoney(totals.tax, form.currency)}</strong></p>
              <p className="grand"><span>Total due</span><strong>{formatMoney(totals.total, form.currency)}</strong></p>
            </div>
            {form.notes.trim() && <p className="notes">{form.notes}</p>}
            <p className="docFoot">Created with the Invoice Generator portfolio project. Sample data only in this demo.</p>
          </article>

          <section className="panel saved noPrint">
            <div className="panelHead">
              <h2>Saved invoices</h2>
              <span className="badge">{saved.length} saved</span>
            </div>
            {saved.length === 0 ? (
              <div className="empty">
                <h3>No saved invoices yet</h3>
                <p>Fill in the form and choose Save invoice. Your saved copy will appear here for quick loading later.</p>
              </div>
            ) : (
              <ul className="savedList">
                {saved.map((entry) => (
                  <li key={entry.id}>
                    <div>
                      <strong>{entry.form.invoiceNumber} for {entry.form.clientName}</strong>
                      <p>Saved on {formatDate(entry.savedAt.slice(0, 10))} with total {formatMoney(entry.total, entry.form.currency)}</p>
                    </div>
                    <div className="actions">
                      <button type="button" className="ghost" onClick={() => loadInvoice(entry)}>Load</button>
                      <button type="button" className="danger" onClick={() => deleteInvoice(entry.id)}>Delete</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </section>
      </main>

      <footer className="footer noPrint">
        <p>Built with React and TypeScript by Ibrahim Khalil Ullah. This is a portfolio project with sample data.</p>
      </footer>
    </div>
  );
}
