# DriveSmart BD — Local Business Manager

This is an installable, offline-first Progressive Web App (PWA). All business records are stored in IndexedDB on your Android phone/browser. No login, cloud database, cloud sync, analytics, or remote data storage is used.

## Features
- Dashboard: monthly sales, gross profit, net operating profit, inventory valuation and low-stock alerts
- Product catalogue with SKU, category, variant, unit, retail/wholesale prices, stock thresholds and archive status
- Multi-item purchases in BDT or supported foreign currencies, exchange rate and additional landed costs
- Moving weighted-average landed cost in BDT; extra landed costs allocated proportionally by purchase value
- Multi-item retail and wholesale sales in BDT or supported foreign currencies
- Automatic COGS, gross profit, stock deduction and historical sale-cost snapshots
- Operating expenses, lifetime P&L and inventory valuation
- Full JSON backup/restore and CSV exports
- Offline cache after first successful load

## Important costing behaviour
- Enter cost only when recording a purchase; never enter cost on a sale.
- Purchase currency is converted to BDT using the exchange rate on that purchase.
- Extra landed costs are allocated proportionally by line purchase value.
- Weighted-average cost updates as stock arrives.
- Each sale snapshots the current average cost. Later purchases do not alter historical sale costs or profits.
- Sales are blocked if stock is insufficient. Each product can appear once per transaction; combine its quantity into one line.
- Stock adjustments change quantity but do not change average cost. Use Purchases for newly acquired stock.

## Install on Android
1. Upload all eight app files (`index.html`, `styles.css`, `app.js`, `manifest.webmanifest`, `sw.js`, `icon.svg`, `icon-192.png`, `icon-512.png`) to the root of your GitHub repository.
2. In GitHub repository Settings → Pages, set the source to **Deploy from a branch**, choose branch `main`, folder `/ (root)`, and save.
3. Wait for GitHub Pages to publish, then open the site URL in Chrome on Android.
4. Chrome menu → **Install app** or **Add to Home screen**.
5. Open the installed app once while online. Its app files will then be cached for offline use.

If GitHub Pages is unavailable for a private repository on your GitHub plan, GitHub may require a public repository. Making the source public does not publish your app records: business records remain in your phone's local browser storage and are never uploaded by this app. Do not add business backup files to GitHub.

## Local data and backup
- Records stay in IndexedDB on the device/browser where the app is installed.
- The static app files are hosted only to let Chrome load/install the app. The app does not send records to the host.
- Settings & Backup → Download full backup saves a JSON file to your phone. Restore it from that file when needed.
- CSV exports are available for products, purchases, sales and expenses.
- Clearing Chrome site data, clearing the app's storage, uninstalling/clearing the app, or losing the phone can erase records. Keep your own backup file safe.
- Backups are manual only. No cloud or automatic backup is performed.

## Accounting limitations
This is an operational business manager, not audited accounting/tax software. Reports include unpaid/partial sales in revenue (accrual-style summary). Customer/supplier ledgers, returns, editing/deleting recorded transactions and statutory tax reports are not included in this build.
