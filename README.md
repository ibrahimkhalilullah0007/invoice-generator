# Invoice Generator

A polished invoicing app built by Ibrahim Khalil Ullah as a portfolio project in December 2026. It helps a freelancer or small business create a clean invoice in minutes, track who has paid, and see the money picture at a glance.

Live demo: https://invoice-generator-theta-rose.vercel.app

Source code: https://github.com/ibrahimkhalilullah0007/invoice-generator

## What it does

You add business and client details, list the work with quantity and rate, set tax, discount, payment terms and status, and watch the totals update as you type. A live preview shows the finished document, including the balance due and the amount written out in words. Saved invoices live in a searchable table, and a dashboard header totals everything billed, collected, outstanding and overdue from that saved data.

## Key features

1. Business and client details with name, email and address fields, plus invoice number, dates, currency, status and payment terms.
2. Line items with add and remove rows, quantity and rate on every row, and a live amount for each row.
3. Automatic subtotal, discount, tax, total, amount paid and balance due calculations.
4. Amount in words on the document, written out from the computed total.
5. Totals dashboard with billed, collected, outstanding and overdue figures, a collected rate bar and a billed by month chart, all computed from the saved invoices.
6. Saved invoices table with Draft, Sent, Paid and Overdue status, where overdue is worked out from the due date.
7. Search and status filtering for saved invoices, with load, duplicate, mark paid, mark sent and delete actions.
8. New invoice numbering that continues the sequence from the saved records.
9. Friendly validation covering emails, dates, line items, tax, discount, amount paid and duplicate invoice numbers.
10. Print view that shows only the invoice document on the page.
11. Rich sample data with eight invoices across clients, amounts, dates and statuses, plus a restore samples action.
12. Browser storage persistence, clear empty states and a responsive layout that stays usable on a phone.

## Stack

1. React with TypeScript for the interface and the typed invoice model.
2. Vite for local development and the production build.
3. Plain CSS for the design system, document styling, charts and print rules.
4. ESLint and Prettier for consistent, checked code.
5. Browser local storage for saved invoices, with no server and no account needed.

## How to run

1. Open a terminal in this project folder.
2. Run `npm install` to install the packages.
3. Run `npm run dev` to start the local site.
4. Open the local address shown in the terminal.
5. Run `npm run lint` and `npm run format:check` to check the code.
6. Run `npm run build` to check the production build.
7. Run `npm run preview` to preview the production build.

## Sample data note

All names, addresses, amounts and dates in the sample invoices are invented sample data created for this portfolio build. Sample appears in every business and client name. No real client, business, payment or result is claimed anywhere in this project, and no data leaves the browser.
