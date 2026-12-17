import { describe, expect, it } from "vitest";
import {
  amountInWords,
  balanceOf,
  billedByMonth,
  dashboardStats,
  displayStatus,
  isOverdue,
  nextInvoiceNumber,
  totalsFor,
  validateInvoice,
  type InvoiceForm,
  type SavedInvoice,
} from "./logic";

function form(partial: Partial<InvoiceForm> = {}): InvoiceForm {
  return {
    businessName: "North Studio Sample",
    businessEmail: "hello@example.com",
    businessAddress: "12 Sample Road, Dhaka",
    clientName: "Bright Retail Sample",
    clientEmail: "accounts@example.com",
    clientAddress: "48 Market Street, Cumilla",
    invoiceNumber: "INV 1001",
    issueDate: "2026-12-01",
    dueDate: "2026-12-15",
    currency: "$",
    taxRate: 0,
    discountRate: 0,
    amountPaid: 0,
    status: "Sent",
    paymentTerms: "Net 14 days",
    notes: "",
    items: [{ id: "one", description: "Website design service", quantity: 1, rate: 100 }],
    ...partial,
  };
}

function saved(partial: Partial<InvoiceForm> = {}, id = "entry1"): SavedInvoice {
  const invoiceForm = form(partial);
  return { id, savedAt: "2026-12-01", form: invoiceForm, total: totalsFor(invoiceForm).total };
}

describe("invoice totals", () => {
  it("adds line items with quantity and rate", () => {
    const totals = totalsFor(
      form({
        items: [
          { id: "a", description: "Design", quantity: 1, rate: 450 },
          { id: "b", description: "Review", quantity: 2, rate: 120 },
          { id: "c", description: "Writing", quantity: 4, rate: 35 },
        ],
      }),
    );
    expect(totals.subtotal).toBe(830);
    expect(totals.total).toBe(830);
    expect(totals.balance).toBe(830);
  });

  it("applies discount before tax", () => {
    const totals = totalsFor(
      form({
        discountRate: 10,
        taxRate: 5,
        items: [{ id: "a", description: "Design", quantity: 1, rate: 1000 }],
      }),
    );
    expect(totals.discount).toBe(100);
    expect(totals.taxable).toBe(900);
    expect(totals.tax).toBe(45);
    expect(totals.total).toBe(945);
  });

  it("tracks part payment and caps paid at the total", () => {
    const part = totalsFor(form({ amountPaid: 40 }));
    expect(part.paid).toBe(40);
    expect(part.balance).toBe(60);
    const over = totalsFor(form({ amountPaid: 500 }));
    expect(over.paid).toBe(100);
    expect(over.balance).toBe(0);
  });

  it("never lets negative quantities or rates reduce the total", () => {
    const totals = totalsFor(
      form({
        items: [
          { id: "a", description: "Design", quantity: -2, rate: 100 },
          { id: "b", description: "Review", quantity: 1, rate: -50 },
        ],
      }),
    );
    expect(totals.total).toBe(0);
  });
});

describe("amount in words", () => {
  it("writes whole amounts, thousands and cents", () => {
    expect(amountInWords(0)).toBe("Zero only");
    expect(amountInWords(945)).toBe("Nine hundred forty five only");
    expect(amountInWords(1234.5)).toBe("One thousand two hundred thirty four and fifty cents only");
    expect(amountInWords(1000000)).toBe("One million only");
  });

  it("rounds cents cleanly and handles small, large and invalid amounts", () => {
    expect(amountInWords(0.5)).toBe("Zero and fifty cents only");
    expect(amountInWords(1.999)).toBe("Two only");
    expect(amountInWords(0.999)).toBe("One only");
    expect(amountInWords(1000000000)).toBe("One billion only");
    expect(amountInWords(-5)).toBe("Zero only");
    expect(amountInWords(Number.NaN)).toBe("Zero only");
  });

  it("keeps totals finite when a number field is cleared", () => {
    const totals = totalsFor(
      form({
        taxRate: Number.NaN,
        discountRate: Number.NaN,
        amountPaid: Number.NaN,
        items: [
          { id: "a", description: "Design", quantity: Number.NaN, rate: 100 },
          { id: "b", description: "Review", quantity: 2, rate: 50 },
        ],
      }),
    );
    expect(totals.subtotal).toBe(100);
    expect(totals.total).toBe(100);
    expect(totals.balance).toBe(100);
  });
});

describe("status and overdue logic", () => {
  const today = "2026-12-12";

  it("marks only sent invoices past the due date as overdue", () => {
    expect(isOverdue(form({ status: "Sent", dueDate: "2026-12-11" }), today)).toBe(true);
    expect(isOverdue(form({ status: "Sent", dueDate: "2026-12-12" }), today)).toBe(false);
    expect(isOverdue(form({ status: "Paid", dueDate: "2026-12-01" }), today)).toBe(false);
    expect(isOverdue(form({ status: "Draft", dueDate: "2026-12-01" }), today)).toBe(false);
    expect(displayStatus(form({ status: "Sent", dueDate: "2026-12-01" }), today)).toBe("Overdue");
    expect(displayStatus(form({ status: "Paid", dueDate: "2026-12-01" }), today)).toBe("Paid");
  });
});

describe("dashboard statistics", () => {
  it("computes billed, collected, outstanding and overdue from saved invoices", () => {
    const entries = [
      saved({ invoiceNumber: "INV 1", status: "Paid", amountPaid: 100 }, "a"),
      saved(
        {
          invoiceNumber: "INV 2",
          status: "Sent",
          dueDate: "2026-12-01",
          amountPaid: 25,
          items: [{ id: "x", description: "Work", quantity: 1, rate: 200 }],
        },
        "b",
      ),
      saved(
        {
          invoiceNumber: "INV 3",
          clientName: "Harbor Clinic Sample",
          status: "Draft",
          items: [{ id: "y", description: "Work", quantity: 1, rate: 300 }],
        },
        "c",
      ),
    ];
    const stats = dashboardStats(entries, "2026-12-12");
    expect(stats.billed).toBe(600);
    expect(stats.collected).toBe(125);
    expect(stats.outstanding).toBe(475);
    expect(stats.overdueCount).toBe(1);
    expect(stats.overdueAmount).toBe(175);
    expect(stats.paidCount).toBe(1);
    expect(stats.clients).toBe(2);
    expect(stats.collectedRate).toBe(21);
    expect(balanceOf(entries[1])).toBe(175);
  });

  it("handles an empty saved list", () => {
    const stats = dashboardStats([], "2026-12-12");
    expect(stats.billed).toBe(0);
    expect(stats.collectedRate).toBe(0);
  });

  it("counts the same client once across spacing and letter case", () => {
    const entries = [
      saved({ invoiceNumber: "INV 1", clientName: "Bright Retail Sample" }, "a"),
      saved({ invoiceNumber: "INV 2", clientName: "  bright retail sample " }, "b"),
      saved({ invoiceNumber: "INV 3", clientName: "" }, "c"),
    ];
    expect(dashboardStats(entries, "2026-12-12").clients).toBe(1);
  });

  it("groups billed amounts by month for the last six months", () => {
    const rows = billedByMonth(
      [
        saved({ issueDate: "2026-12-03" }, "a"),
        saved(
          {
            issueDate: "2026-12-10",
            items: [{ id: "x", description: "Work", quantity: 1, rate: 50 }],
          },
          "b",
        ),
        saved({ issueDate: "2026-10-05" }, "c"),
        saved({ issueDate: "2025-01-05" }, "d"),
      ],
      new Date(2026, 11, 12),
    );
    expect(rows).toHaveLength(6);
    expect(rows[5]).toEqual({ label: "Dec", amount: 150, count: 2 });
    expect(rows[3]).toEqual({ label: "Oct", amount: 100, count: 1 });
    expect(rows[0].amount).toBe(0);
  });

  it("continues the invoice number sequence", () => {
    expect(nextInvoiceNumber([])).toBe("INV 1001");
    expect(
      nextInvoiceNumber([saved({ invoiceNumber: "INV 1008" }, "a"), saved({ invoiceNumber: "INV 1002" }, "b")]),
    ).toBe("INV 1009");
  });
});

describe("validation", () => {
  it("accepts a complete invoice", () => {
    expect(validateInvoice(form(), [], null)).toEqual([]);
  });

  it("flags bad emails, reversed dates and broken line items", () => {
    const problems = validateInvoice(
      form({
        clientEmail: "not an email",
        issueDate: "2026-12-15",
        dueDate: "2026-12-01",
        items: [{ id: "a", description: "", quantity: 0, rate: -5 }],
      }),
      [],
      null,
    );
    expect(problems).toContain("Check the client email address.");
    expect(problems).toContain("The due date cannot fall before the issue date.");
    expect(problems).toContain("Describe line item 1.");
    expect(problems).toContain("Quantity must be above zero on line item 1.");
    expect(problems).toContain("Rate cannot be below zero on line item 1.");
  });

  it("flags tax, discount, overpayment and duplicate numbers", () => {
    const existing = saved({ invoiceNumber: "INV 1001" }, "existing");
    const problems = validateInvoice(form({ taxRate: 120, discountRate: 150 }), [existing], null);
    expect(problems).toContain("Tax must sit between zero and one hundred percent.");
    expect(problems).toContain("Discount must sit between zero and one hundred percent.");
    expect(validateInvoice(form({ amountPaid: 500 }), [], null)).toContain(
      "Amount paid is higher than the invoice total.",
    );
    expect(problems).toContain("That invoice number is already used by a saved invoice.");
    expect(validateInvoice(form(), [existing], "existing")).toEqual([]);
  });

  it("flags cleared number fields and payment on a zero total invoice", () => {
    const problems = validateInvoice(
      form({
        taxRate: Number.NaN,
        amountPaid: 10,
        items: [{ id: "a", description: "Free review", quantity: Number.NaN, rate: 0 }],
      }),
      [],
      null,
    );
    expect(problems).toContain("Quantity must be above zero on line item 1.");
    expect(problems).toContain("Tax must sit between zero and one hundred percent.");
    expect(problems).toContain("Amount paid is higher than the invoice total.");
  });
});
