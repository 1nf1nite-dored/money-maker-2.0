# The Money Maker

Offline-first POS, inventory, and credit-ledger app for local retail merchants.
Built with React Native (Expo) + TypeScript + SQLite. Company: Infinite Forge.

## Setup (from scratch)

1. **Install Node.js 18+** if you don't have it.
2. Unzip this project, then from inside the folder:
   ```bash
   npm install -g expo-cli eas-cli   # optional, npx works without global installs
   npm install
   ```
3. **Run in development** (Expo Go on your phone, or an emulator):
   ```bash
   npx expo start
   ```
   Scan the QR code with the Expo Go app (Android) to load it on your phone.

   > Note: `expo-camera` barcode scanning needs a real device or an emulator
   > with a working camera passthrough — the iOS Simulator's fake camera and
   > some Android emulators won't produce real scans. Test on a physical
   > phone for the barcode features.

4. **Build a standalone installable APK** (once you're happy with it):
   ```bash
   npx eas build --platform android --profile preview
   ```
   You'll need a free Expo account (`npx eas login`) the first time. This
   produces a `.apk` you can hand directly to clients — no Play Store needed.

## Project layout

```
src/
  database/     SQLite schema + service layer (products, sales, debt)
  screens/      Home, Sales (POS), Inventory, Debt
  components/   Shared UI: Card, Button, Input, Chip, Modal, BarcodeScannerModal
  navigation/   Bottom-tab navigator
  utils/        Currency/date formatting, WhatsApp deep links
  theme.ts      Dark slate + emerald color system
```

## Data model

- **products** — name, barcode (unique), cost/selling price, stock, low-stock threshold.
- **customers** — name, phone.
- **sales** + **sale_items** — every checkout, line by line, with cost captured
  at sale time so profit reporting stays accurate even if prices change later.
- **debt_payments** — payments a customer makes against their running balance.
  A customer's balance is *derived*, not stored: it's `(credit sales - amount
  paid at checkout) - (debt payments since)`. This keeps the ledger always
  consistent with the sales history instead of two numbers that can drift apart.

## What's implemented

- Dashboard: today's sales, profit, transaction count, low-stock alerts, total debt.
- Inventory: add/edit/delete products, search, barcode scan to look up or create.
- Sales: search or scan to build a cart, adjust quantities, checkout with
  cash / mobile money / credit, inline new-customer creation for credit sales,
  automatic stock deduction, optional WhatsApp receipt.
- Debt: per-customer balance list, payment recording, payment history,
  one-tap WhatsApp payment reminders.

## Not yet built (natural next steps)

- Receipts as shareable images/PDFs rather than just a WhatsApp text message.
- Reports screen (weekly/monthly sales & profit trends, CSV export).
- Multi-user/staff accounts and permissions.
- Data backup/restore (export the SQLite file, or sync to cloud storage).
