# Harvest Trade OS

Build "TechCoop Trade OS", an internal ERP prototype for an agri-commodity trading company in Vietnam. It buys cashew, coffee, durian etc. from cooperatives, sells to domestic and export buyers, runs QC and logistics, and gives suppliers cash advances.

Stack: React + Tailwind + shadcn/ui, mock data in local state. Dense enterprise UI with sidebar, EN/VI toggle, VND/USD, and a role switcher (Sales, Sourcing, Credit, QC, Ops, Finance, Management).

Screens:
1. Dashboard: KPIs (volume MT, margin %, OTIF %, credit utilization %, overdue) + alerts feed.
2. Deal Workspace: sales contract, purchase contracts (multiple suppliers), lots, shipments & documents, finance, activity log.
3. Suppliers (score, OTIF, credit limit used/available).
4. QC inspection form per lot.
5. Logistics kanban + document checklist (CI, PL, phyto, C/O, B/L).
6. Credit: advance approval queue + aging.

Statuses as badges, valid transitions only:
- Deal: Draft > Contracted > Sourcing > In execution > Delivered > Settled
- Lot: Ready > Inspecting > Passed / Downgraded / Failed > Shipped
- Advance: Requested > Approved > Disbursed > Recovered / Overdue

Rules:
- Block advances above the supplier's available credit limit.
- Only Passed or Downgraded lots can join a shipment; Downgraded price = -5% (grade B) or -12% (grade C).
- Supplier payment = lot value - advances - claims.
- Block invoicing if B/L qty differs from lot total by more than 0.5%.

Seed: 8 suppliers, 5 buyers, 6 deals, ~20 lots; include one downgraded lot, one shortfall alert and one overdue advance.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/870250bf-81f3-4601-bff8-14ed3767184f).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
