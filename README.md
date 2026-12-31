# RenceData frontend

Vue 3 + Vite + Tailwind 4. Brand: RenceData (royal blue, bright yellow, white).
UI uses glass panels, rounded cards and Lucide icons.

## Setup

```bash
npm install
cp .env.example .env      # set VITE_API_URL to the backend URL
npm run dev
npm run build             # production build in dist/
```

## Pages (hash routing)

| Route | Page |
|---|---|
| `#/` | Home: networks, quick top-up, contacts |
| `#/n/{CODE}` | Bundles for MTN / TELECEL / AIRTELTIGO, checkout |
| `#/track` | Track an order by reference |
| `#/stores` | Seller sign in / register + seller console |
| `#/s/{slug}` | Public seller shop (also `#/s/{slug}/{CODE}`) |
| `#/store-guide` | How selling on RenceData works |
| `#/admin` | Admin console (overview, packages, orders, refunds, stores, withdrawals, settings) |

## Checkout

The backend creates the order and initialises Paystack. The frontend opens the
Paystack popup, then polls the order until delivery finishes. In local mock
mode the popup is skipped.

## Admin console

- **Overview**: today and total revenue/profit, orders, DataPadi wallet.
- **Packages**: edit prices, switch packages on/off, sync catalog, bulk
  "All on / All off" per network.
- **Orders**: filter by status, search, open an order to see the provider
  reference, timeline, refresh, retry and change status.
- **Refunds**: refund failed or review orders; history tab.
- **Stores**: view stores, suspend or activate.
- **Withdrawals**: approve (Paystack transfer), reject, retry.
- **Settings**: open/close the shop, DataPadi wallet balance and ledger.

## Removed from the old frontend

AFA registration, partner/tenant console and docs, MTN Express, SMS and push
alerts, order batches, provider/routing panels.
