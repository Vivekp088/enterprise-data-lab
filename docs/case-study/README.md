# Ticket pipeline

[Open the demo](https://vivekp088.github.io/work/bi/pipeline.html) · [Source revision](https://github.com/Vivekp088/power-bi-service-desk/tree/c7ed0e0a8632a4e0a9e35761b17a87defa3310ec) · [Verification file](https://github.com/Vivekp088/power-bi-service-desk/blob/c7ed0e0a8632a4e0a9e35761b17a87defa3310ec/benchmark.csv)

## Which tickets belong in the service target denominator?

Open tickets are kept separate from completed outcomes. The SQL benchmark gives an independent check on the reporting calculation.

![Ticket pipeline application, captured on 28 December 2026](screen.jpg)

## How it works

```mermaid
flowchart LR
  N0["Synthetic CSV"] --> N1["Validate records"] --> N2["SQL aggregation"] --> N3["Power BI comparison"]
```

## Reproduce the observation

Load the practice set, inspect the queue counts and compare the aggregate against the All row of the benchmark.

545 of 600 synthetic tickets were resolved. Of those, 421 met target. Dividing by 545 gives 77.2%, while using all 600 would give 70.2%.

## Scope and limitations

These are educational records. The percentages are not an employer performance claim.

The screenshot records the public demo on 28 December 2026. The linked checks cover the source revision. The hosted demo may change independently.

## Build evidence

- [Project checks](https://github.com/Vivekp088/power-bi-service-desk/actions/runs/51237795372) · success
- [CodeQL](https://github.com/Vivekp088/power-bi-service-desk/actions/runs/51237795330) · success
