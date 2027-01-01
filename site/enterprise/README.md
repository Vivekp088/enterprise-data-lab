# Enterprise Data Lab · Simulation 01

From the repository root run `python -m http.server 8765 --bind 127.0.0.1 --directory site`. Open [Enterprise Data Lab](http://127.0.0.1:8765/enterprise/) or the [original Service Desk dashboard](http://127.0.0.1:8765/). The static exercise works without a database service, MATLAB or Power BI.

## Follow a purchase order

Use PO 4108. The supplier billed 970 boxes at $50 against an order for 1,000. Only 900 are recorded as received. Ask receiving to reconcile the remaining 70 before releasing the invoice. There is no evidence of fraud or of a specific IT cause. The simulation associates existing ticket 109 with this order for context.

All six orders have one product and one invoice each. Amounts are whole US dollars, with no freight, taxes, credits or price differences. Review the part of each invoice exceeding the lower of ordered and received value. Sum those differences individually to get $6,700. Netting all invoices against all receipts happens to produce the same figure here. It would conceal exceptions when other suppliers underbill. The three possible routes are simplified training rules.

## Reproduce the results

- Use Python 3.12 and SQLite 3.37 or newer. Run `python enterprise.py` at the root to rebuild ledger.js from orders.csv, match.sql and the original tickets.csv. The script joins in memory and does not modify the warehouse.
- Run `python enterprise.py --check` and `python -m unittest test_enterprise -v` to check source consistency, keys, amounts and model scores.
- The service desk uses the existing browser engine and embedded ticket snapshot. Compliance counts resolved tickets with hours at or below target, divided by all resolved tickets. The priority filter affects the queue chart and ticket list only.
- Three predictors use the same resolved tickets opened in January–April 2026. The baseline predicts the training mean. The group model averages within queue and priority. Ordinary least squares uses the priority deadline in hours with an intercept. The plot shows the first 24 held-out tickets. Mean absolute error uses the entire May–June holdout. Missing completion timestamps prevent a strict as-of backtest. Excluding unresolved tickets may understate wait times.
- To reproduce the linear model in MATLAB, download compare.m and tickets.csv to the same folder and run compare from that folder. MATLAB has not been run here.
- Open the existing ServiceDesk.pbip from the Power BI ZIP in Power BI Desktop for ticket analysis. The site charts are browser implementations. The procurement exercise is a separate SQLite model, with no live SAP connection. No operational data is collected.
