# Contributing to Service Desk Data Lab

[Setup](README.md) · [Benchmark](benchmark.csv) · [Security](.github/SECURITY.md) · [Illustrated case study](docs/case-study/README.md)

## Reconcile the reporting denominator

Read the All row of benchmark.csv and independently add the four team rows.

**Expected result** — 600 tickets = 545 resolved + 55 open. The target rate is 421 / 545 = 77.2% to one decimal place. Open tickets are outside this measure.

**Regression to try** — Move one synthetic unresolved ticket between teams. The overall denominator must stay fixed. Recompute the aggregate from counts instead of averaging percentages.

## Reproduce the checks

Run from the repository root after following the setup in the README.

```sh
python check.py
python -m unittest -v
```

On December 28, 2026, at [6f3820a](https://github.com/Vivekp088/power-bi-service-desk/tree/6f3820ab13da24f302255eaa3f5f28d04ba79277), Independent CSV reconciliation matched all four team totals for tickets, resolved, open and within target.

The CSV check covers the synthetic benchmark. Refreshing Power BI and reproducing SQL results require separate checks.

## Submit a change

Include the smallest synthetic input that demonstrates the problem, the expected and actual outcomes, and a regression test. Record the runtime version and any skipped checks. For UI changes, include a keyboard walkthrough and check the narrow layout. Identify the tested commit separately from the public demo, which may be pinned to an earlier revision.
