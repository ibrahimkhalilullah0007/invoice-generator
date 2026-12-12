import { useEffect, useMemo, useState } from "react";

type Status = "Draft" | "Sent" | "Paid";
type StatusFilter = "All statuses" | Status | "Overdue";

interface LineItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
}

interface InvoiceForm {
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
  amountPaid: number;
  status: Status;
  paymentTerms: string;
  notes: string;
  items: LineItem[];
}

interface SavedInvoice {
  id: string;
  savedAt: string;
  form: InvoiceForm;
  total: number;
}

const STORAGE_KEY = "invoiceGeneratorSavedInvoicesV2";
const STATUSES: Status[] = ["Draft", "Sent", "Paid"];
const TERMS = ["Due on receipt", "Net 7 days", "Net 14 days", "Net 30 days", "Net 45 days"];

function makeId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function dateOffset(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return date.getFullYear() + "-" + month + "-" + day;
}

function formatDate(value: string): string {
  if (!value) return "Not set";
  const date = new Date(value + "T00:00:00");
  if (Number.isNaN(date.getTime())) return "Not set";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

function formatMoney(amount: number, currency: string): string {
  return currency + amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function totalsFor(form: InvoiceForm) {
  const subtotal = form.items.reduce((sum, item) => sum + Math.max(0, item.quantity) * Math.max(0, item.rate), 0);
  const discount = subtotal * (Math.min(100, Math.max(0, form.discountRate)) / 100);
  const taxable = subtotal - discount;
  const tax = taxable * (Math.max(0, form.taxRate) / 100);
  const total = taxable + tax;
  const paid = Math.min(total, Math.max(0, form.amountPaid));
  return { subtotal, discount, taxable, tax, total, paid, balance: total - paid };
}

const ONES = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

function wordsUnderThousand(value: number): string {
  const parts: string[] = [];
  const hundreds = Math.floor(value / 100);
  const rest = value % 100;
  if (hundreds > 0) parts.push(ONES[hundreds] + " hundred");
  if (rest >= 20) {
    const tens = Math.floor(rest / 10);
    const ones = rest % 10;
    parts.push(ones > 0 ? TENS[tens] + " " + ONES[ones] : TENS[tens]);
  } else if (rest > 0) {
    parts.push(ONES[rest]);
  }
  return parts.join(" ");
}

function amountInWords(amount: number): string {
  const whole = Math.floor(amount);
  const cents = Math.round((amount - whole) * 100);
  if (whole === 0 && cents === 0) return "Zero only";
  const scales: Array<[number, string]> = [
    [1000000, "million"],
    [1000, "thousand"],
    [1, ""],
  ];
  let remaining = whole;
  const parts: string[] = [];
  for (const [scale, label] of scales) {
    const chunk = Math.floor(remaining / scale);
    if (chunk > 0) {
      parts.push(wordsUnderThousand(chunk) + (label ? " " + label : ""));
      remaining = remaining % scale;
    }
  }
  let result = parts.join(" ");
  if (cents > 0) result += " and " + wordsUnderThousand(cents) + " cents";
  return result.charAt(0).toUpperCase() + result.slice(1) + " only";
}

function isOverdue(form: InvoiceForm): boolean {
  return form.status === "Sent" && form.dueDate !== "" && form.dueDate < dateOffset(0);
}

function displayStatus(form: InvoiceForm): string {
  return isOverdue(form) ? "Overdue" : form.status;
}

function item(id: string, description: string, quantity: number, rate: number): LineItem {
  return { id, description, quantity, rate };
}

const BUSINESS = {
  businessName: "North Studio Sample",
  businessEmail: "hello@example.com",
  businessAddress: "12 Sample Road, Dhaka",
};

function sampleInvoice(
  id: string,
  number: string,
  clientName: string,
  clientAddress: string,
  issued: number,
  due: number,
  status: Status,
  taxRate: number,
  discountRate: number,
  amountPaid: number,
  terms: string,
  items: LineItem[],
): SavedInvoice {
  const form: InvoiceForm = {
    ...BUSINESS,
    clientName,
    clientEmail: "accounts@example.com",
    clientAddress,
    invoiceNumber: number,
    issueDate: dateOffset(issued),
    dueDate: dateOffset(due),
    currency: "$",
    taxRate,
    discountRate,
    amountPaid,
    status,
    paymentTerms: terms,
    notes: "Thank you for your business. Sample invoice for portfolio demonstration.",
    items,
  };
  return { id, savedAt: dateOffset(issued), form, total: totalsFor(form).total };
}

const SAMPLE_SAVED: SavedInvoice[] = [
  sampleInvoice(
    "sampleA",
    "INV 1001",
    "Bright Retail Sample",
    "48 Market Street, Cumilla",
    -2,
    12,
    "Sent",
    5,
    10,
    0,
    "Net 14 days",
    [
      item("a1", "Website design service", 1, 450),
      item("a2", "Search engine optimisation review", 2, 120),
      item("a3", "Content writing support", 4, 35),
    ],
  ),
  sampleInvoice(
    "sampleB",
    "INV 1002",
    "Harbor Clinic Sample",
    "7 Lake View Road, Dhaka",
    -34,
    -20,
    "Paid",
    0,
    0,
    980,
    "Net 14 days",
    [
      item("b1", "Appointment page build", 1, 620),
      item("b2", "Booking form setup", 1, 240),
      item("b3", "Staff training session", 2, 60),
    ],
  ),
  sampleInvoice(
    "sampleC",
    "INV 1003",
    "Green Grocer Sample",
    "21 Station Road, Chattogram",
    -21,
    -7,
    "Sent",
    5,
    0,
    0,
    "Net 14 days",
    [
      item("c1", "Online store setup", 1, 540),
      item("c2", "Product photo guidance", 3, 45),
      item("c3", "Delivery zone configuration", 1, 95),
    ],
  ),
  sampleInvoice(
    "sampleD",
    "INV 1004",
    "Atlas Travel Sample",
    "9 Airport Road, Sylhet",
    -9,
    21,
    "Sent",
    5,
    5,
    300,
    "Net 30 days",
    [
      item("d1", "Tour booking pages", 4, 160),
      item("d2", "Payment gateway integration", 1, 280),
      item("d3", "Email template design", 2, 70),
    ],
  ),
  sampleInvoice(
    "sampleE",
    "INV 1005",
    "Bright Retail Sample",
    "48 Market Street, Cumilla",
    -64,
    -50,
    "Paid",
    5,
    0,
    0,
    "Net 14 days",
    [item("e1", "Monthly website care plan", 1, 180), item("e2", "Landing page for a seasonal offer", 1, 260)],
  ),
  sampleInvoice(
    "sampleF",
    "INV 1006",
    "North School Sample",
    "3 College Road, Cumilla",
    -5,
    25,
    "Draft",
    0,
    15,
    0,
    "Net 30 days",
    [
      item("f1", "Admissions page redesign", 1, 480),
      item("f2", "Notice board feature", 1, 150),
      item("f3", "Photo gallery setup", 2, 55),
    ],
  ),
  sampleInvoice(
    "sampleG",
    "INV 1007",
    "Harbor Clinic Sample",
    "7 Lake View Road, Dhaka",
    -96,
    -82,
    "Paid",
    0,
    10,
    0,
    "Net 14 days",
    [item("g1", "Website refresh", 1, 700), item("g2", "Doctor profile pages", 6, 50)],
  ),
  sampleInvoice(
    "sampleH",
    "INV 1008",
    "Craft House Sample",
    "15 Artisan Lane, Rajshahi",
    -16,
    14,
    "Sent",
    5,
    0,
    200,
    "Net 30 days",
    [item("h1", "Handmade goods storefront", 1, 590), item("h2", "Checkout testing and fixes", 5, 40)],
  ),
];
// Paid sample invoices record the full amount as received.
for (const entry of SAMPLE_SAVED) {
  if (entry.form.status === "Paid") {
    entry.form.amountPaid = entry.total;
  }
}

const sampleForm: InvoiceForm = JSON.parse(JSON.stringify(SAMPLE_SAVED[0].form)) as InvoiceForm;

function blankForm(nextNumber: string): InvoiceForm {
  return {
    ...BUSINESS,
    clientName: "",
    clientEmail: "",
    clientAddress: "",
    invoiceNumber: nextNumber,
    issueDate: dateOffset(0),
    dueDate: dateOffset(14),
    currency: "$",
    taxRate: 0,
    discountRate: 0,
    amountPaid: 0,
    status: "Draft",
    paymentTerms: "Net 14 days",
    notes: "",
    items: [item("first", "", 1, 0)],
  };
}

function loadSaved(): SavedInvoice[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return SAMPLE_SAVED;
    const parsed = JSON.parse(raw) as SavedInvoice[];
    return Array.isArray(parsed) ? parsed : SAMPLE_SAVED;
  } catch {
    return SAMPLE_SAVED;
  }
}

export default function App() {
  const [form, setForm] = useState<InvoiceForm>(sampleForm);
  const [saved, setSaved] = useState<SavedInvoice[]>(loadSaved);
  const [editingId, setEditingId] = useState<string | null>(SAMPLE_SAVED[0].id);
  const [errors, setErrors] = useState<string[]>([]);
  const [message, setMessage] = useState("Sample invoices are loaded so you can explore every feature right away.");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All statuses");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  }, [saved]);

  const totals = useMemo(() => totalsFor(form), [form]);

  const dashboard = useMemo(() => {
    const billed = saved.reduce((sum, entry) => sum + entry.total, 0);
    const collected = saved.reduce((sum, entry) => sum + Math.min(entry.total, Math.max(0, entry.form.amountPaid)), 0);
    const outstanding = billed - collected;
    const overdueEntries = saved.filter((entry) => isOverdue(entry.form));
    const overdueAmount = overdueEntries.reduce(
      (sum, entry) => sum + (entry.total - Math.min(entry.total, Math.max(0, entry.form.amountPaid))),
      0,
    );
    const paidCount = saved.filter((entry) => entry.form.status === "Paid").length;
    const clients = new Set(saved.map((entry) => entry.form.clientName)).size;
    return {
      billed,
      collected,
      outstanding,
      overdueCount: overdueEntries.length,
      overdueAmount,
      paidCount,
      clients,
      collectedRate: billed > 0 ? Math.round((collected / billed) * 100) : 0,
    };
  }, [saved]);

  const monthRows = useMemo(() => {
    const rows: Array<{ label: string; amount: number; count: number }> = [];
    const now = new Date();
    for (let back = 5; back >= 0; back -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - back, 1);
      const label = date.toLocaleDateString("en-GB", { month: "short" });
      const entries = saved.filter((entry) => {
        const issued = new Date(entry.form.issueDate + "T00:00:00");
        return issued.getFullYear() === date.getFullYear() && issued.getMonth() === date.getMonth();
      });
      rows.push({
        label,
        amount: entries.reduce((sum, entry) => sum + entry.total, 0),
        count: entries.length,
      });
    }
    return rows;
  }, [saved]);
  const monthMax = Math.max(1, ...monthRows.map((row) => row.amount));

  const visibleSaved = useMemo(() => {
    const term = search.trim().toLowerCase();
    return saved.filter((entry) => {
      const matchesSearch =
        !term || (entry.form.invoiceNumber + " " + entry.form.clientName).toLowerCase().includes(term);
      const matchesStatus = statusFilter === "All statuses" || displayStatus(entry.form) === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [saved, search, statusFilter]);

  function updateField<K extends keyof InvoiceForm>(key: K, value: InvoiceForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function updateItem(id: string, patch: Partial<LineItem>) {
    setForm((current) => ({
      ...current,
      items: current.items.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)),
    }));
  }

  function addItem() {
    setForm((current) => ({
      ...current,
      items: [...current.items, item(makeId(), "", 1, 0)],
    }));
  }

  function removeItem(id: string) {
    setForm((current) => ({
      ...current,
      items: current.items.length > 1 ? current.items.filter((entry) => entry.id !== id) : current.items,
    }));
  }

  function validate(): string[] {
    const problems: string[] = [];
    const emailOk = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
    if (!form.businessName.trim()) problems.push("Add your business name.");
    if (!form.clientName.trim()) problems.push("Add the client name.");
    if (!form.invoiceNumber.trim()) problems.push("Add an invoice number.");
    if (form.businessEmail && !emailOk(form.businessEmail)) {
      problems.push("Check the business email address.");
    }
    if (form.clientEmail && !emailOk(form.clientEmail)) {
      problems.push("Check the client email address.");
    }
    if (!form.issueDate) problems.push("Add the issue date.");
    if (!form.dueDate) problems.push("Add the due date.");
    if (form.issueDate && form.dueDate && form.dueDate < form.issueDate) {
      problems.push("The due date cannot fall before the issue date.");
    }
    if (form.items.length === 0) problems.push("Add at least one line item.");
    form.items.forEach((entry, index) => {
      if (!entry.description.trim()) problems.push("Describe line item " + String(index + 1) + ".");
      if (entry.quantity <= 0) {
        problems.push("Quantity must be above zero on line item " + String(index + 1) + ".");
      }
      if (entry.rate < 0) problems.push("Rate cannot be below zero on line item " + String(index + 1) + ".");
    });
    if (form.taxRate < 0 || form.taxRate > 100) problems.push("Tax must sit between zero and one hundred percent.");
    if (form.discountRate < 0 || form.discountRate > 100) {
      problems.push("Discount must sit between zero and one hundred percent.");
    }
    if (form.amountPaid < 0) problems.push("Amount paid cannot be below zero.");
    if (form.amountPaid > totals.total && totals.total > 0) {
      problems.push("Amount paid is higher than the invoice total.");
    }
    const duplicate = saved.some(
      (entry) =>
        entry.id !== editingId &&
        entry.form.invoiceNumber.trim().toLowerCase() === form.invoiceNumber.trim().toLowerCase(),
    );
    if (duplicate) problems.push("That invoice number is already used by a saved invoice.");
    return problems;
  }

  function saveInvoice() {
    const problems = validate();
    setErrors(problems);
    if (problems.length > 0) {
      setMessage("Please fix the points listed below, then save again.");
      return;
    }
    const snapshot = JSON.parse(JSON.stringify(form)) as InvoiceForm;
    if (editingId) {
      setSaved((current) =>
        current.map((entry) =>
          entry.id === editingId ? { ...entry, form: snapshot, total: totals.total, savedAt: dateOffset(0) } : entry,
        ),
      );
      setMessage("Invoice " + form.invoiceNumber + " updated in this browser.");
    } else {
      const entry: SavedInvoice = {
        id: makeId(),
        savedAt: dateOffset(0),
        form: snapshot,
        total: totals.total,
      };
      setSaved((current) => [entry, ...current]);
      setEditingId(entry.id);
      setMessage("Invoice saved in this browser. You can load it again from the saved list.");
    }
  }

  function loadInvoice(entry: SavedInvoice) {
    setForm(JSON.parse(JSON.stringify(entry.form)) as InvoiceForm);
    setEditingId(entry.id);
    setErrors([]);
    setMessage("Invoice " + entry.form.invoiceNumber + " loaded into the editor.");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function duplicateInvoice(entry: SavedInvoice) {
    const copy = JSON.parse(JSON.stringify(entry.form)) as InvoiceForm;
    copy.invoiceNumber = entry.form.invoiceNumber + " copy";
    copy.status = "Draft";
    copy.amountPaid = 0;
    copy.issueDate = dateOffset(0);
    copy.dueDate = dateOffset(14);
    setForm(copy);
    setEditingId(null);
    setErrors([]);
    setMessage("A draft copy is ready. Give it a fresh invoice number, then save.");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function deleteInvoice(entry: SavedInvoice) {
    setSaved((current) => current.filter((savedEntry) => savedEntry.id !== entry.id));
    if (editingId === entry.id) setEditingId(null);
    setMessage("Invoice " + entry.form.invoiceNumber + " deleted from this browser.");
  }

  function setEntryStatus(entry: SavedInvoice, status: Status) {
    setSaved((current) =>
      current.map((savedEntry) => {
        if (savedEntry.id !== entry.id) return savedEntry;
        const nextForm = { ...savedEntry.form, status };
        if (status === "Paid") nextForm.amountPaid = savedEntry.total;
        if (status === "Draft" && savedEntry.form.status === "Paid") nextForm.amountPaid = 0;
        return { ...savedEntry, form: nextForm };
      }),
    );
    if (editingId === entry.id) {
      setForm((current) => ({
        ...current,
        status,
        amountPaid: status === "Paid" ? totals.total : current.amountPaid,
      }));
    }
    setMessage("Invoice " + entry.form.invoiceNumber + " marked as " + status + ".");
  }

  function newInvoice() {
    const numbers = saved
      .map((entry) => Number(entry.form.invoiceNumber.replace(/[^0-9]/g, "")))
      .filter((value) => Number.isFinite(value));
    const next = (numbers.length > 0 ? Math.max(...numbers) : 1000) + 1;
    setForm(blankForm("INV " + String(next)));
    setEditingId(null);
    setErrors([]);
    setMessage("Blank invoice ready with the next number in sequence. Add your own details.");
  }

  function restoreSamples() {
    setSaved(SAMPLE_SAVED);
    setForm(JSON.parse(JSON.stringify(SAMPLE_SAVED[0].form)) as InvoiceForm);
    setEditingId(SAMPLE_SAVED[0].id);
    setErrors([]);
    setMessage("Sample invoices restored.");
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
            Build a clean invoice in minutes, track who has paid, and see your money at a glance. Add the work, set tax
            and discount, then print a polished document for your client.
          </p>
          <p className="sampleNote">Sample data only. No real client or business is shown here.</p>
        </div>
        <div className="heroCard">
          <span>Balance due on this invoice</span>
          <strong>{formatMoney(totals.balance, form.currency)}</strong>
          <small>
            Total {formatMoney(totals.total, form.currency)} across {form.items.length} line items, status{" "}
            {displayStatus(form)}
          </small>
        </div>
      </header>

      <section className="dashboard noPrint" aria-label="Invoice totals dashboard">
        <article>
          <span>Total billed</span>
          <strong>{formatMoney(dashboard.billed, "$")}</strong>
          <small>
            {saved.length} saved invoices for {dashboard.clients} sample clients
          </small>
        </article>
        <article className="collectedCard">
          <span>Collected</span>
          <strong>{formatMoney(dashboard.collected, "$")}</strong>
          <small>{dashboard.collectedRate} percent of everything billed</small>
          <span className="rateTrack">
            <span className="rateBar" style={{ width: dashboard.collectedRate + "%" }} />
          </span>
        </article>
        <article>
          <span>Outstanding</span>
          <strong>{formatMoney(dashboard.outstanding, "$")}</strong>
          <small>{dashboard.paidCount} invoices fully paid</small>
        </article>
        <article className={dashboard.overdueCount > 0 ? "overdueCard" : ""}>
          <span>Overdue</span>
          <strong>{formatMoney(dashboard.overdueAmount, "$")}</strong>
          <small>
            {dashboard.overdueCount === 1
              ? "One sent invoice is past its due date"
              : dashboard.overdueCount + " sent invoices are past their due dates"}
          </small>
        </article>
        <article className="chartCard">
          <span>Billed by month</span>
          <div className="monthChart" aria-label="Amount billed in each of the last six months">
            {monthRows.map((row) => (
              <div className="monthCol" key={row.label}>
                <span
                  className="monthBar"
                  style={{ height: Math.max(6, (row.amount / monthMax) * 100) + "%" }}
                  title={row.label + " billed " + formatMoney(row.amount, "$")}
                />
                <strong>{row.count}</strong>
                <small>{row.label}</small>
              </div>
            ))}
          </div>
          <small>Bars show billed amount. Numbers show invoice count.</small>
        </article>
      </section>

      <p className="status noPrint" role="status">
        {message}
      </p>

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
            <h2>{editingId ? "Edit invoice" : "New invoice"}</h2>
            <div className="actions">
              <button type="button" className="ghost" onClick={newInvoice}>
                Start new
              </button>
              <button type="button" className="ghost" onClick={restoreSamples}>
                Restore samples
              </button>
            </div>
          </div>

          <h3>Your business</h3>
          <div className="grid2">
            <label>
              Business name
              <input
                value={form.businessName}
                onChange={(e) => updateField("businessName", e.target.value)}
                placeholder="Your business name"
              />
            </label>
            <label>
              Business email
              <input
                value={form.businessEmail}
                onChange={(e) => updateField("businessEmail", e.target.value)}
                placeholder="you@example.com"
              />
            </label>
          </div>
          <label>
            Business address
            <input
              value={form.businessAddress}
              onChange={(e) => updateField("businessAddress", e.target.value)}
              placeholder="Street, city"
            />
          </label>

          <h3>Client</h3>
          <div className="grid2">
            <label>
              Client name
              <input
                value={form.clientName}
                onChange={(e) => updateField("clientName", e.target.value)}
                placeholder="Client name"
              />
            </label>
            <label>
              Client email
              <input
                value={form.clientEmail}
                onChange={(e) => updateField("clientEmail", e.target.value)}
                placeholder="client@example.com"
              />
            </label>
          </div>
          <label>
            Client address
            <input
              value={form.clientAddress}
              onChange={(e) => updateField("clientAddress", e.target.value)}
              placeholder="Street, city"
            />
          </label>

          <h3>Invoice settings</h3>
          <div className="grid3">
            <label>
              Invoice number
              <input value={form.invoiceNumber} onChange={(e) => updateField("invoiceNumber", e.target.value)} />
            </label>
            <label>
              Status
              <select value={form.status} onChange={(e) => updateField("status", e.target.value as Status)}>
                {STATUSES.map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </label>
            <label>
              Payment terms
              <select value={form.paymentTerms} onChange={(e) => updateField("paymentTerms", e.target.value)}>
                {TERMS.map((term) => (
                  <option key={term}>{term}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid3">
            <label>
              Issue date
              <input type="date" value={form.issueDate} onChange={(e) => updateField("issueDate", e.target.value)} />
            </label>
            <label>
              Due date
              <input type="date" value={form.dueDate} onChange={(e) => updateField("dueDate", e.target.value)} />
            </label>
            <label>
              Currency symbol
              <select value={form.currency} onChange={(e) => updateField("currency", e.target.value)}>
                <option value="$">Dollar sign</option>
                <option value="£">Pound sign</option>
                <option value="€">Euro sign</option>
                <option value="Tk ">Taka</option>
              </select>
            </label>
          </div>
          <div className="grid3">
            <label>
              Tax percent
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={form.taxRate}
                onChange={(e) => updateField("taxRate", Number(e.target.value))}
              />
            </label>
            <label>
              Discount percent
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={form.discountRate}
                onChange={(e) => updateField("discountRate", Number(e.target.value))}
              />
            </label>
            <label>
              Amount already paid
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.amountPaid}
                onChange={(e) => updateField("amountPaid", Number(e.target.value))}
              />
            </label>
          </div>

          <div className="panelHead">
            <h3>Line items</h3>
            <button type="button" className="primary small" onClick={addItem}>
              Add row
            </button>
          </div>
          <div className="items">
            {form.items.map((entry, index) => (
              <div className="itemRow" key={entry.id}>
                <label className="grow">
                  Description {index + 1}
                  <input
                    value={entry.description}
                    onChange={(e) => updateItem(entry.id, { description: e.target.value })}
                    placeholder="Describe the work"
                  />
                </label>
                <label>
                  Quantity
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={entry.quantity}
                    onChange={(e) => updateItem(entry.id, { quantity: Number(e.target.value) })}
                  />
                </label>
                <label>
                  Rate
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={entry.rate}
                    onChange={(e) => updateItem(entry.id, { rate: Number(e.target.value) })}
                  />
                </label>
                <div className="lineTotal">
                  <span>Amount</span>
                  <strong>{formatMoney(Math.max(0, entry.quantity) * Math.max(0, entry.rate), form.currency)}</strong>
                </div>
                <button
                  type="button"
                  className="danger"
                  onClick={() => removeItem(entry.id)}
                  disabled={form.items.length === 1}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <label>
            Notes for the client
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => updateField("notes", e.target.value)}
              placeholder="Payment terms or a short thank you note"
            />
          </label>

          <div className="actions big">
            <button type="button" className="primary" onClick={saveInvoice}>
              {editingId ? "Save changes" : "Save invoice"}
            </button>
            <button type="button" className="secondary" onClick={printInvoice}>
              Print invoice
            </button>
          </div>
          <p className="hint">
            Saved invoices stay in this browser through local storage. Nothing is sent to a server.
          </p>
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
                <p>
                  <span>Number</span>
                  <strong>{form.invoiceNumber || "Not set"}</strong>
                </p>
                <p>
                  <span>Status</span>
                  <strong>{displayStatus(form)}</strong>
                </p>
                <p>
                  <span>Issued</span>
                  <strong>{formatDate(form.issueDate)}</strong>
                </p>
                <p>
                  <span>Due</span>
                  <strong>{formatDate(form.dueDate)}</strong>
                </p>
                <p>
                  <span>Terms</span>
                  <strong>{form.paymentTerms}</strong>
                </p>
              </div>
            </div>
            <div className="billTo">
              <span>Billed to</span>
              <strong>{form.clientName || "Client name"}</strong>
              <p>{form.clientAddress || "Client address"}</p>
              <p>{form.clientEmail || "Client email"}</p>
            </div>
            <div className="tableWrap">
              <table>
                <thead>
                  <tr>
                    <th>Description</th>
                    <th>Quantity</th>
                    <th>Rate</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {form.items.map((entry) => (
                    <tr key={entry.id}>
                      <td>{entry.description || "Untitled work"}</td>
                      <td>{entry.quantity}</td>
                      <td>{formatMoney(entry.rate, form.currency)}</td>
                      <td>{formatMoney(Math.max(0, entry.quantity) * Math.max(0, entry.rate), form.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="totals">
              <p>
                <span>Subtotal</span>
                <strong>{formatMoney(totals.subtotal, form.currency)}</strong>
              </p>
              <p>
                <span>Discount at {form.discountRate} percent</span>
                <strong>{formatMoney(totals.discount, form.currency)}</strong>
              </p>
              <p>
                <span>Tax at {form.taxRate} percent</span>
                <strong>{formatMoney(totals.tax, form.currency)}</strong>
              </p>
              <p className="grand">
                <span>Total</span>
                <strong>{formatMoney(totals.total, form.currency)}</strong>
              </p>
              <p>
                <span>Amount paid</span>
                <strong>{formatMoney(totals.paid, form.currency)}</strong>
              </p>
              <p className="balanceRow">
                <span>Balance due</span>
                <strong>{formatMoney(totals.balance, form.currency)}</strong>
              </p>
            </div>
            <p className="wordsLine">
              <span>Amount in words</span>
              {amountInWords(totals.total)}
            </p>
            {form.notes.trim() && <p className="notes">{form.notes}</p>}
            <p className="docFoot">
              Created with the Invoice Generator portfolio project. Sample data only in this demo.
            </p>
          </article>
        </section>
      </main>

      <section className="panel saved noPrint" aria-label="Saved invoices">
        <div className="panelHead">
          <h2>Saved invoices</h2>
          <span className="badge">{saved.length} saved in this browser</span>
        </div>
        <div className="savedFilters">
          <label>
            Search saved invoices
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by number or client"
            />
          </label>
          <label>
            Status
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}>
              <option>All statuses</option>
              <option>Draft</option>
              <option>Sent</option>
              <option>Paid</option>
              <option>Overdue</option>
            </select>
          </label>
        </div>
        {saved.length === 0 ? (
          <div className="empty">
            <h3>No saved invoices yet</h3>
            <p>Fill in the form and choose Save invoice. Your saved copy will appear here for quick loading later.</p>
            <button type="button" className="primary" onClick={restoreSamples}>
              Restore sample invoices
            </button>
          </div>
        ) : visibleSaved.length === 0 ? (
          <div className="empty">
            <h3>No invoices match that search</h3>
            <p>Try a different client name, invoice number or status.</p>
            <button
              type="button"
              className="ghost"
              onClick={() => {
                setSearch("");
                setStatusFilter("All statuses");
              }}
            >
              Clear search and filter
            </button>
          </div>
        ) : (
          <div className="tableWrap">
            <table className="savedTable">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Client</th>
                  <th>Issued</th>
                  <th>Due</th>
                  <th>Status</th>
                  <th>Total</th>
                  <th>Balance</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleSaved.map((entry) => {
                  const balance = entry.total - Math.min(entry.total, Math.max(0, entry.form.amountPaid));
                  const shown = displayStatus(entry.form);
                  return (
                    <tr key={entry.id} className={editingId === entry.id ? "editingRow" : ""}>
                      <td>
                        <strong>{entry.form.invoiceNumber}</strong>
                      </td>
                      <td>{entry.form.clientName}</td>
                      <td>{formatDate(entry.form.issueDate)}</td>
                      <td>{formatDate(entry.form.dueDate)}</td>
                      <td>
                        <span className={"statusPill " + shown.toLowerCase()}>{shown}</span>
                      </td>
                      <td>{formatMoney(entry.total, entry.form.currency)}</td>
                      <td>{formatMoney(balance, entry.form.currency)}</td>
                      <td>
                        <div className="rowActions">
                          <button type="button" className="ghost smallBtn" onClick={() => loadInvoice(entry)}>
                            Load
                          </button>
                          <button type="button" className="ghost smallBtn" onClick={() => duplicateInvoice(entry)}>
                            Duplicate
                          </button>
                          {entry.form.status !== "Paid" ? (
                            <button
                              type="button"
                              className="ghost smallBtn"
                              onClick={() => setEntryStatus(entry, "Paid")}
                            >
                              Mark paid
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="ghost smallBtn"
                              onClick={() => setEntryStatus(entry, "Sent")}
                            >
                              Mark sent
                            </button>
                          )}
                          <button type="button" className="danger smallBtn" onClick={() => deleteInvoice(entry)}>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <footer className="footer noPrint">
        <p>
          Built with React and TypeScript by Ibrahim Khalil Ullah in December 2026. This is a portfolio project with
          sample data.
        </p>
      </footer>
    </div>
  );
}
