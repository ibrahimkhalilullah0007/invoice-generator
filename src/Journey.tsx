const steps = [
  {
    title: "Enter the details",
    body: "Add your business and client names, emails and addresses, then the invoice number, dates, currency, status and payment terms.",
  },
  {
    title: "List the work",
    body: "Add line items with quantity and rate, then set discount, tax and any amount already paid. Totals and balance due update as you type.",
  },
  {
    title: "Check the document",
    body: "The live preview shows the finished invoice with the balance due and the total written out in words, before you send anything.",
  },
  {
    title: "Save and print",
    body: "Save the invoice to the saved list, then print a clean page that shows only the document itself.",
  },
  {
    title: "Track the money",
    body: "Search and filter saved invoices by status, mark them sent or paid, and watch billed, collected, outstanding and overdue totals update. Invoices shown here are sample data.",
  },
];

export default function Journey() {
  return (
    <section className="journey noPrint" aria-labelledby="howItWorksTitle">
      <div className="journeyHead">
        <p className="eyebrow">Customer journey</p>
        <h2 id="howItWorksTitle">How it works</h2>
        <p className="journeyWho">
          <strong>Who it is for:</strong> a freelancer or small business owner who bills clients and wants to know who
          has paid.
        </p>
      </div>
      <ol className="journeySteps">
        {steps.map((step) => (
          <li key={step.title}>
            <strong>{step.title}</strong>
            <p>{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
