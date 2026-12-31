# Sunset Cohorts

Segment inactive subscribers using clicks, purchases and replies while giving new signups time to engage.

**[Download the offline app](https://github.com/rhfardin/sunset-cohorts/releases/latest/download/sunset-cohorts.html)** · [Sample CSV](example.csv) · [Other email tools](https://github.com/rhfardin/open-source-projects)

Open the downloaded HTML file in a modern desktop browser and select **Load example**. You can also clone the repository and open `index.html` alongside its scripts. No account, server or package installation required.

## Try the example

```csv
contact,joined,last_click,last_purchase,last_reply
c1,2026-05-23,,,
c2,2025-12-01,2026-05-01,,
c3,2025-12-01,,2026-03-20,
c4,2025-12-01,,,
```

The first result is **new**. Set your reference date before running. Exclude automated clicks upstream. Open events are intentionally excluded.

## Read the report

One contact per row. Use YYYY-MM-DD for dates and leave unknown activity blank. The newest signal wins. Without a signal, age starts at signup. Both thresholds are inclusive and refer to calendar days. The reference date is fixed for reproducibility. Pass `as_of=2026-07-01` to change it.

Investigate missing tracking before suppressing an entire cohort. A sunset_review flag is a prompt for review. It cannot infer intent.

## Automate a run

Use Node.js 22 or later. The command reads a UTF-8 CSV file or `-` for standard input. Results go to standard output. Invalid input exits with code 2. Review decisions are data and exit successfully.

```sh
node cli.cjs example.csv > report.csv
node cli.cjs --demo --json
node --test
```

Options and defaults

- `as_of=2026-06-01` for reference date
- `quiet_days=60` for cooling after days
- `sunset_days=120` for sunset after days

Use comma-separated UTF-8 text with unique headers. Surround cells containing commas or line breaks with double quotes and double any quotes within them. Outer whitespace is trimmed. Browser imports are limited to 12 MB and preview 100 results. CSV downloads prefix formula-like text with an apostrophe. Use JSON for unescaped values.

Data stays in memory in the browser. Keep exports private. Work on copies and review decisions before changing a live campaign. This initial release has been tested with synthetic examples.

## Development

Edit `engine.js` for the shared calculation and `app.js` for the browser controls. Run `node build.cjs` to generate the standalone HTML. See [contribution guidelines](CONTRIBUTING.md). MIT licensed.
