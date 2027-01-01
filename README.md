# Asteron Supply

**How did a purchase order for 50 sensors turn into a bill for 52?**

[Open the dashboard](https://vivekp088.github.io/work/bi/enterprise/) · [Follow the guide](https://vivekp088.github.io/work/bi/enterprise/#guide) · [Compare models](https://vivekp088.github.io/work/bi/enterprise/#ml) · [Inspect the data](https://vivekp088.github.io/work/bi/enterprise/#data)

Follow ticket **#160** through purchasing, inventory and finance. Match order 4112 against the warehouse receipt, verify the discrepancy with Purchasing and apply an $800 credit. The corrected balance is $20,000. Check the journal in SQL before recording payment.

## Explore the workspace

| Business question | Where to look | Evidence |
| --- | --- | --- |
| Which department is over budget? | [Company performance](https://vivekp088.github.io/work/bi/enterprise/#company) | Compare ten teams and trace allocations back to monthly overhead. |
| Where did profit move? | [Profit explorer](https://vivekp088.github.io/work/bi/enterprise/#profit) | Switch from share to dollars across four fiscal years. |
| Which invoices need review? | [Invoice matching](https://vivekp088.github.io/work/bi/enterprise/#sap) | Compare six purchase orders, receipts and invoices using SAP-style controls. |
| Which tickets may miss a deadline? | [Model comparison](https://vivekp088.github.io/work/bi/enterprise/#ml) | Compare four approaches on 174 later tickets. Change the threshold and inspect missed cases and false alerts. |
| Can another analyst reproduce the result? | [SQL](https://vivekp088.github.io/work/bi/enterprise/#sql) · [Python](https://vivekp088.github.io/work/bi/enterprise/#book) | Inspect journal entries, rerun calculations and export a notebook. |

At a 25% threshold, logistic regression flagged 61 of 174 test tickets. Of those, 23 missed their deadline. The model caught 23 of the 43 late tickets. The [model notes](site/enterprise/README.md) explain the time split and exclusions.

## Run locally

From the repository root, start the static site with `python -m http.server 8765 --bind 127.0.0.1 --directory site`. Open [the workspace](http://127.0.0.1:8765/enterprise/) or [the original service report](http://127.0.0.1:8765/). The hosted workspace links require the matching portfolio release.

Weekly actions last until reload or restart. Export your journal first. Asteron’s records are synthetic. The separate Olist study uses public data. Payments stay in the browser and no live SAP system is connected.

[Operations notebook](site/enterprise/operations.ipynb) · [Power BI project](ServiceDesk.pbip) · [Invoice matching SQL](site/enterprise/match.sql) · [Illustrated case study](docs/case-study/README.md) · [Checks](https://github.com/Vivekp088/enterprise-data-lab/actions/workflows/checks.yml)

## Abstract

I built Service Desk Analytics & Intelligence to investigate how support-ticket data can inform operational decisions through validated data pipelines, relational databases and business intelligence reporting. The project combines a 600-ticket synthetic benchmark, SQL warehouse, Python, Streamlit, Jupyter and an editable Power BI report to analyze service-level compliance, unresolved workload and queue performance. Its purpose is to make metrics reproducible across tools while documenting data limitations and database administration practices.

## Interactive analysis

Run `python -m http.server 8080 --bind 127.0.0.1 --directory site` and open http://127.0.0.1:8080. Use executive, SLA, ticket and data-quality pages; filter by queue, priority and opening cohort; inspect priority heatmaps and target sensitivity; download filtered CSV or import a schema-compatible unquoted CSV locally. Streamlit now exports the canonical schema accepted by the browser. New SQLite warehouses record a normalized dataset identity and distinguish the benchmark-equivalent dataset from unverified imports. [Methods and database lab](site/guide.html). The dashboard renders its own charts in JavaScript. Select a queue or month, then inspect the matching tickets. The query studio runs editable examples against the original benchmark independently of report filters. SQLite runs locally through sql.js and the Python exercises use Skulpt, a subset of Python 3. Use the notebook for pandas and other full Python packages. Both browser runtimes and their licenses are bundled in site/lib. The Streamlit app and database labs run separately. See the [engineering failure journal](docs/failure-journal.md).

## Launch the application

Python 3.10+ (3.12 recommended). Clone or download the repository.

```sh
python warehouse.py
python verify_database.py
python -m pip install -r requirements.txt
python -m streamlit run dashboard.py --server.address 127.0.0.1
```

Open the local URL printed by Streamlit. Filter queue, priority and month; inspect SLA, backlog, misses, duration and ticket detail; export filtered CSV. The database build refuses to overwrite existing files. The core warehouse and tests require only Python.

## Executive benchmark

| Queue | Resolved | Open | Within target | Compliance |
| --- | ---: | ---: | ---: | ---: |
| Devices | 126 | 17 | 74 | 58.7% |
| Connectivity | 150 | 12 | 122 | 81.3% |
| Identity | 120 | 11 | 99 | 82.5% |
| Applications | 149 | 15 | 126 | 84.6% |
| **Total** | **545** | **55** | **421** | **77.2%** |

Devices contributes 52 of 124 misses (41.9%). Investigate sample tickets by priority and collect assignment and waiting timestamps before making staffing changes. The data is intentionally synthetic.

## Project surfaces

| Surface | Skills |
| --- | --- |
| [Power BI project](ServiceDesk.pbip) | DAX, Power Query, interactive business reporting |
| [Streamlit](dashboard.py) | SQL-backed filters, visualizations, CSV export |
| [Jupyter EDA](notebooks/01_service_desk_eda.ipynb) | pandas, cleaning, distributions, SQL and charts |
| [External Kaggle adapter](notebooks/02_kaggle_external_eda.ipynb) | Source provenance, separate categorical profiling |
| [SQLite](warehouse.py) | ETL, normalized schema, transactions, constraints |
| [PostgreSQL](docs/database-labs.md) | Docker, SQL, query plans, grants, backup workflow |
| [Oracle](sql/oracle/schema.sql) | Dialect-specific DDL, Python loader, catalog/plan exercises |
| [DBA utilities](dba.py) | Integrity checks, verified SQLite backup and restore |
| [SQL analysis](sql/analysis.sql) | Joins, CTEs, windows, ranking, aggregation and KPIs |

## Data pipeline

```mermaid
flowchart LR
 A[Seeded CSV] --> B[Validated ETL]
 B --> C[Relational warehouse]
 C --> D[SQL KPI views]
 D --> E[Dashboard]
 A --> F[Power BI]
 A --> G[Jupyter / Kaggle]
 C --> H[Backup and restore]
```

## Engineering decisions

The correct SLA denominator is 545 resolved tickets, not all 600. Using 421/600 incorrectly produces 70.2%; the weighted resolved-only calculation is 77.2%. Open workload is separate, and equality counts within target. Filters with no resolved tickets show no rate.

The warehouse has a ticket fact and queue, priority and month dimensions. It enforces referential integrity, uses explicit transactions, and refuses destructive reloads. SQL views share definitions across engines. The [data dictionary](data/README.md) explains scope and source.

## Power BI

Download the full project folder, open ServiceDesk.pbip in Windows Power BI Desktop with project/enhanced report support and refresh. The embedded CSV matches the original source. Check cards against benchmark.csv and exercise the report filters. Existing model/visual sources are unchanged. Desktop rendering remains a manual acceptance step; no packaged PBIX is supplied.

```dax
SLA compliance = DIVIDE([Within target], [Resolved])
```

## Validation

```sh
python check.py
python -m unittest -v
```

CI covers the original PBIP consistency check, SQLite warehouse and restore drill, PostgreSQL benchmark and analytical queries, and execution of the primary notebook. The external notebook runs its no-data template in CI, not a downloaded Kaggle dataset. Oracle scripts need separate execution in an authorized instance. Review CI status before relying on the release.

## Scope

Synthetic educational data, not real employer or customer records. No external dataset redistribution, Kaggle publication, production DB access, Oracle runtime verification or Power BI Desktop test is claimed. The optional external notebook stays separate from SLA metrics. The original generator build.py can overwrite generated Power BI files; run only in a copy.

[Original benchmark](benchmark.csv) · [Architecture](docs/architecture.md)

## Data library

Open [site/datasets.html](site/datasets.html) for the original 600-ticket benchmark, generated 5,000 and 20,000-ticket teaching files, direct dashboard links and an import walkthrough. The public UCI dataset (Amaral, Fantinato & Peres, 2018, DOI 10.24432/C57S4H, CC BY 4.0) is processed separately with `prepare_uci.py` into an incident-level CSV for Power BI. Latest valid update per incident; ties retain the last input row, missing/invalid update times are excluded, and elapsed hours are wall-clock rather than business hours. Source SLA flags are preserved without assigning synthetic targets. The public adapter is tested with a fixture; actual full UCI execution must be verified separately.

## Model, compare and publish

After loading SQLite, run the [resolution-time notebook](notebooks/03_resolution_model.ipynb) and [visual analysis exercise](docs/visual-analysis.md). Compare holdout error before choosing a model. Build the Excel workbook and Tableau data source from the same warehouse with the commands below. The notebook workflow also publishes the benchmark files as an analysis-pack artifact.

```sh
python -m pip install openpyxl
python warehouse.py
python analysis_pack.py
python package_reports.py
python -m unittest -v test_packaged_reports
```

### Check a result across tools

1. Run the queue workload exercise in SQL and again in Python. Applications should have 164 tickets. Filter the visual report to Applications and verify that 149 are resolved and 15 remain open.
2. Extract [PowerBI.zip](site/files/PowerBI.zip) with its folder structure intact. Open ServiceDesk.pbip in Power BI Desktop. Check the queue totals against the browser report.
3. Open the [Tableau starter](site/files/ServiceDesk.twbx) and inspect workload by queue, monthly intake and mean resolution hours. If prompted for the text connection, select [tableau.csv](site/files/tableau.csv). To use the unpackaged TWB, place this CSV under Data next to the workbook.
4. Compare the [Excel detail sheet](site/files/operations.xlsx) against the SQLite ticket_detail view. Count ticket IDs for volume. Count nonblank hours for resolved work.

Rebuild downloads from a clean benchmark checkout. The automated package tests validate archive contents, data consistency and worksheet structure. Desktop rendering needs a separate check in each BI application.
