export type Status = "Draft" | "Sent" | "Paid";

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
}

export interface InvoiceForm {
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

export interface SavedInvoice {
  id: string;
  savedAt: string;
  form: InvoiceForm;
  total: number;
}

export const STATUSES: Status[] = ["Draft", "Sent", "Paid"];
export const TERMS = ["Due on receipt", "Net 7 days", "Net 14 days", "Net 30 days", "Net 45 days"];

export function dateOffset(days: number, from: Date = new Date()): string {
  const date = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  date.setDate(date.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return date.getFullYear() + "-" + month + "-" + day;
}

export interface InvoiceTotals {
  subtotal: number;
  discount: number;
  taxable: number;
  tax: number;
  total: number;
  paid: number;
  balance: number;
}

function safeNumber(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

export function totalsFor(form: InvoiceForm): InvoiceTotals {
  const subtotal = form.items.reduce(
    (sum, item) => sum + Math.max(0, safeNumber(item.quantity)) * Math.max(0, safeNumber(item.rate)),
    0,
  );
  const discount = subtotal * (Math.min(100, Math.max(0, safeNumber(form.discountRate))) / 100);
  const taxable = subtotal - discount;
  const tax = taxable * (Math.max(0, safeNumber(form.taxRate)) / 100);
  const total = taxable + tax;
  const paid = Math.min(total, Math.max(0, safeNumber(form.amountPaid)));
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

export function amountInWords(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "Zero only";
  // Round to cents first, so 1.999 reads as two and never as one hundred cents.
  const rounded = Math.round(amount * 100) / 100;
  const whole = Math.floor(rounded);
  const cents = Math.round((rounded - whole) * 100);
  if (whole === 0 && cents === 0) return "Zero only";
  const scales: Array<[number, string]> = [
    [1000000000, "billion"],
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
  let result = parts.length > 0 ? parts.join(" ") : "zero";
  if (cents > 0) result += " and " + wordsUnderThousand(cents) + " cents";
  return result.charAt(0).toUpperCase() + result.slice(1) + " only";
}

export function isOverdue(form: InvoiceForm, today: string = dateOffset(0)): boolean {
  return form.status === "Sent" && form.dueDate !== "" && form.dueDate < today;
}

export function displayStatus(form: InvoiceForm, today: string = dateOffset(0)): string {
  return isOverdue(form, today) ? "Overdue" : form.status;
}

export function balanceOf(entry: SavedInvoice): number {
  return entry.total - Math.min(entry.total, Math.max(0, entry.form.amountPaid));
}

export interface DashboardStats {
  billed: number;
  collected: number;
  outstanding: number;
  overdueCount: number;
  overdueAmount: number;
  paidCount: number;
  clients: number;
  collectedRate: number;
}

export function dashboardStats(saved: SavedInvoice[], today: string = dateOffset(0)): DashboardStats {
  const billed = saved.reduce((sum, entry) => sum + entry.total, 0);
  const collected = saved.reduce((sum, entry) => sum + Math.min(entry.total, Math.max(0, entry.form.amountPaid)), 0);
  const overdueEntries = saved.filter((entry) => isOverdue(entry.form, today));
  return {
    billed,
    collected,
    outstanding: billed - collected,
    overdueCount: overdueEntries.length,
    overdueAmount: overdueEntries.reduce((sum, entry) => sum + balanceOf(entry), 0),
    paidCount: saved.filter((entry) => entry.form.status === "Paid").length,
    clients: new Set(saved.map((entry) => entry.form.clientName.trim().toLowerCase()).filter((name) => name !== ""))
      .size,
    collectedRate: billed > 0 ? Math.round((collected / billed) * 100) : 0,
  };
}

export interface MonthRow {
  label: string;
  amount: number;
  count: number;
}

export function billedByMonth(saved: SavedInvoice[], now: Date = new Date()): MonthRow[] {
  const rows: MonthRow[] = [];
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
}

export function nextInvoiceNumber(saved: SavedInvoice[]): string {
  const numbers = saved
    .map((entry) => Number(entry.form.invoiceNumber.replace(/[^0-9]/g, "")))
    .filter((value) => Number.isFinite(value) && value > 0);
  const next = (numbers.length > 0 ? Math.max(...numbers) : 1000) + 1;
  return "INV " + String(next);
}

export function validateInvoice(form: InvoiceForm, saved: SavedInvoice[], editingId: string | null): string[] {
  const problems: string[] = [];
  const emailOk = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
  const totals = totalsFor(form);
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
    if (!Number.isFinite(entry.quantity) || entry.quantity <= 0) {
      problems.push("Quantity must be above zero on line item " + String(index + 1) + ".");
    }
    if (!Number.isFinite(entry.rate) || entry.rate < 0) {
      problems.push("Rate cannot be below zero on line item " + String(index + 1) + ".");
    }
  });
  if (!Number.isFinite(form.taxRate) || form.taxRate < 0 || form.taxRate > 100) {
    problems.push("Tax must sit between zero and one hundred percent.");
  }
  if (!Number.isFinite(form.discountRate) || form.discountRate < 0 || form.discountRate > 100) {
    problems.push("Discount must sit between zero and one hundred percent.");
  }
  if (!Number.isFinite(form.amountPaid) || form.amountPaid < 0) {
    problems.push("Amount paid cannot be below zero.");
  }
  if (Number.isFinite(form.amountPaid) && form.amountPaid > totals.total) {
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
