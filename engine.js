"use strict";
// Parse quoted fields without guessing the delimiter or dropping malformed rows.
function readCSV(text, required) {
  const rows = [];
  let row = [],
    field = "",
    quoted = false,
    closed = false;
  const endField = () => {
    row.push(field);
    field = "";
    closed = false;
  };
  const endRow = () => {
    endField();
    if (row.length > 1 || row[0].trim()) rows.push(row);
    row = [];
  };
  text = text.replace(/^\uFEFF/, "");
  if (text.length > 12000000)
    throw Error("Split the input into files below 12 million characters.");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c != '"') field += c;
      else if (text[i + 1] == '"') {
        field += '"';
        i++;
      } else {
        quoted = false;
        closed = true;
      }
    } else if (c === ",") endField();
    else if (c === "\n" || c === "\r") {
      endRow();
      if (c === "\r" && text[i + 1] === "\n") i++;
    } else if (closed)
      throw Error(
        "Unexpected character after a closing quote at record " +
          (rows.length + 1),
      );
    else if (c === '"') {
      if (field) throw Error("Unexpected quote at record " + (rows.length + 1));
      quoted = true;
    } else field += c;
  }
  if (quoted) throw Error("Unclosed CSV quote");
  endRow();
  const headers = (rows.shift() || []).map((x) => x.trim().toLowerCase());
  if (!rows.length)
    throw Error("Include the header and at least one data row.");
  if (new Set(headers).size !== headers.length || headers.includes(""))
    throw Error("Use unique, nonempty headers.");
  for (const h of required)
    if (!headers.includes(h)) throw Error("Missing column " + h);
  return rows.map((values, i) => {
    if (values.length !== headers.length)
      throw Error("Wrong column count at record " + (i + 2));
    return Object.fromEntries(headers.map((h, j) => [h, values[j].trim()]));
  });
}
function csv(rows) {
  const quote = (v) => {
    let s = String(v ?? "");
    if (typeof v === "string" && /^[\s\x00-\x1f]*[=+@\-＝＋＠－]/u.test(s))
      s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  const keys = Object.keys(rows[0]);
  return (
    [keys, ...rows.map((r) => keys.map((k) => r[k]))]
      .map((line) => line.map(quote).join(","))
      .join("\r\n") + "\r\n"
  );
}
function run(text, settings = {}) {
  const opts = Object.fromEntries(
    Object.entries(info.options).map(([key, [, defaultValue]]) => [
      key,
      settings[key] ?? defaultValue,
    ]),
  );
  for (const key of Object.keys(settings))
    if (!Object.hasOwn(info.options, key)) throw Error("Unknown option " + key);
  const rows = readCSV(text, info.columns);
  const results = analyze(rows, opts);
  if (!results.length) throw Error("No reportable records.");
  return results;
}
const info = {
  slug: "sunset-cohorts",
  name: "Sunset Cohorts",
  description:
    "Segment inactive subscribers using clicks, purchases and replies while giving new signups time to engage.",
  options: {
    as_of: ["Reference date", "2026-06-01"],
    quiet_days: ["Cooling after days", "60"],
    sunset_days: ["Sunset after days", "120"],
  },
  example:
    "contact,joined,last_click,last_purchase,last_reply\nc1,2026-05-23,,,\nc2,2025-12-01,2026-05-01,,\nc3,2025-12-01,,2026-03-20,\nc4,2025-12-01,,,\n",
  columns: ["contact", "joined", "last_click", "last_purchase", "last_reply"],
  guide:
    "Set your reference date before running. Exclude automated clicks upstream. Open events are intentionally excluded.",
};
function analyze(rows, { as_of, quiet_days, sunset_days }) {
  const now = day(as_of),
    quiet = integer(quiet_days, 1, 3650),
    sunset = integer(sunset_days, quiet + 1, 7300);
  const seen = new Set();
  return rows.map(
    ({ contact, joined, last_click, last_purchase, last_reply }) => {
      if (!contact || seen.has(contact))
        throw Error("Supply one row per unique contact.");
      seen.add(contact);
      const start = day(joined);
      const activity = [last_click, last_purchase, last_reply]
        .filter(Boolean)
        .map(day);
      if (start > now || activity.some((t) => t < start || t > now))
        throw Error(
          "Check join and activity dates against the reference date.",
        );
      const age = (now - Math.max(start, ...activity)) / 86400000;
      return {
        contact,
        decision:
          age >= sunset
            ? "sunset_review"
            : age >= quiet
              ? "cooling"
              : activity.length
                ? "engaged"
                : "new",
        days_since_signal: age,
        last_signal: activity.length
          ? new Date(Math.max(...activity)).toISOString().slice(0, 10)
          : "no activity",
      };
    },
  );
}
function integer(value, min, max) {
  if (!/^\d+$/.test(value) || +value < min || +value > max)
    throw Error("Expected an integer from " + min + " to " + max + ".");
  return +value;
}
function day(value) {
  const t = Date.parse(value + "T00:00:00Z");
  if (
    !/^\d{4}-\d\d-\d\d$/.test(value) ||
    !Number.isFinite(t) ||
    new Date(t).toISOString().slice(0, 10) !== value
  )
    throw Error("Enter valid dates as YYYY-MM-DD.");
  return t;
}

if (typeof module !== "undefined") module.exports = { run, info, csv, readCSV };
