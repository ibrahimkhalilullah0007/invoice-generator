# Invoice Generator

A polished invoicing app built by Ibrahim Khalil Ullah as a portfolio project in December 2026. It helps a freelancer or small business create a clean invoice in minutes, track who has paid, and see the money picture at a glance.

Live demo: https://invoice-generator-theta-rose.vercel.app

Source code: https://github.com/ibrahimkhalilullah0007/invoice-generator

## What it does

You add business and client details, list the work with quantity and rate, set tax, discount, payment terms and status, and watch the totals update as you type. A live preview shows the finished document, including the balance due and the amount written out in words. Saved invoices live in a searchable table, and a dashboard header totals everything billed, collected, outstanding and overdue from that saved data.

## Customer journey

Who it is for: a freelancer or small business owner who bills clients and wants to know who has paid.

1. Enter business and client details, then invoice number, dates, currency, status and payment terms.
2. List the work as line items with quantity and rate, then set discount, tax and amount already paid while totals update live.
3. Check the document preview, including balance due and the total written out in words.
4. Save the invoice, then print a clean page that shows only the document.
5. Track the money by searching and filtering saved invoices, marking them sent or paid, and reading billed, collected, outstanding and overdue totals. Invoices shown are sample data.

Usability touches include undo after a delete, inline errors beside the field that needs attention, and a sticky save bar that keeps the balance due in view.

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
4. ESLint and Prettier for consistent, checked code, with Vitest unit tests for the core logic.
5. Browser local storage for saved invoices, with no server and no account needed.

## How to run

1. Open a terminal in this project folder.
2. Run `npm install` to install the packages.
3. Run `npm run dev` to start the local site.
4. Open the local address shown in the terminal.
5. Run `npm run lint` and `npm run format:check` to check the code.
6. Run `npm run build` to check the production build.
7. Run `npm run preview` to preview the production build.

## Architecture

The interface lives in `src/App.tsx` and renders the editor, the live document preview, the totals dashboard and the saved invoices table. All pure business logic lives in `src/lib/logic.ts`, separate from React, so it can be tested on its own. That module owns the typed invoice model, totals with discount before tax, balance due, amount in words, overdue detection, dashboard statistics, billed by month grouping, invoice number sequencing and validation. The component keeps only view state such as search, the status filter and the invoice being edited, and every figure on screen comes from the logic module applied to the current records.

The data model is one typed invoice with business and client details, number, issue and due dates, currency, tax and discount rates, amount paid, status, payment terms, notes and a list of line items with quantity and rate. A saved invoice stores the full form plus its computed total, and the dashboard is always recomputed from the saved list rather than stored, so the numbers cannot drift. Records persist in browser local storage under a versioned key, so a future shape change can migrate cleanly.

Key decisions worth noting. Overdue is a derived state, worked out from status and due date, never stored, so it stays correct as days pass. Discount applies before tax, matching common invoicing practice, and the amount paid is capped at the total so a balance can never go below zero. Printing uses dedicated print styles that show only the document, which keeps the output clean without a PDF library.

Honest limitations. This is a portfolio build with sample data and no account system, so invoices live in one browser only and totals assume one currency across the saved list. A production version would add authentication, a hosted database, a PDF generation service for emailing invoices, online payment links, automatic reminder emails for overdue invoices, and multi currency reporting.

## Tests

Automated unit tests cover the logic module, including line item totals, discount and tax order, part payment and balance, amount in words, overdue detection, dashboard statistics, billed by month grouping, number sequencing and validation rules. Run them with `npm test`. Lint, format and the production build run with `npm run lint`, `npm run format:check` and `npm run build`.

## Quality notes

1. Amount in words rounds to cents before it writes the words, so an amount that rounds up to a whole unit reads cleanly. Amounts under one unit, very large amounts and invalid values are covered by tests.
2. Totals stay finite when a number field is cleared, and validation names the field that needs a real number instead of saving a broken invoice.
3. The client count treats spacing and letter case as the same client, so the dashboard does not inflate the number.
4. The monthly chart carries a proper image role with its label, and validation messages announce themselves when they appear.

## Sample data note

All names, addresses, amounts and dates in the sample invoices are invented sample data created for this portfolio build. Sample appears in every business and client name. No real client, business, payment or result is claimed anywhere in this project, and no data leaves the browser.
