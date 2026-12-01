import test from "node:test";
import assert from "node:assert/strict";
import { escapeCsvCell } from "../csv";
import { formatShortDate } from "../date";
import {
  getEpcCompleteness,
  getBrandCompleteness,
  getWriterCompleteness,
} from "../completeness";
import { isTransientError, withBackoff } from "../timeout";

test("escapeCsvCell neutralizes spreadsheet formula prefixes and escapes quotes", () => {
  assert.equal(escapeCsvCell("Acme Solar"), '"Acme Solar"');
  assert.equal(escapeCsvCell('He said "Hi"'), '"He said ""Hi"""');
  assert.equal(escapeCsvCell("=CMD()"), '"\'=CMD()"');
  assert.equal(escapeCsvCell("+12345"), '"\'+12345"');
  assert.equal(escapeCsvCell("-100"), '"\'-100"');
  assert.equal(escapeCsvCell("@SUM(A1:A2)"), '"\'@SUM(A1:A2)"');
  assert.equal(escapeCsvCell(null), '""');
});

test("formatShortDate formats valid dates with abbreviated month and handles invalid input", () => {
  assert.equal(formatShortDate("2026-11-30T00:00:00Z"), "30 Nov 2026");
  assert.equal(formatShortDate(null), "—");
  assert.equal(formatShortDate("not-a-date"), "—");
});

test("getEpcCompleteness scores empty vs complete EPC profiles accurately", () => {
  const empty = getEpcCompleteness({ companyName: "My Company" }, 0, 0);
  assert.equal(empty.score, 0);
  assert.equal(empty.missing.length, 8);

  const full = getEpcCompleteness(
    {
      companyName: "Solar Corp",
      ceoName: "Jane Doe",
      sectors: ["Residential"],
      logoUrl: "https://example.com/logo.png",
      about: "Trusted EPC",
      website: "https://solarcorp.pk",
      socialLinks: ["https://linkedin.com/company/solarcorp"],
    },
    1,
    2
  );
  assert.equal(full.score, 100);
  assert.deepEqual(full.missing, []);
});

test("withBackoff retries transient errors and does not retry non-transient errors", async () => {
  assert.equal(isTransientError({ status: 429 }), true);
  assert.equal(isTransientError(new Error("403 Forbidden")), false);

  let attempts = 0;
  const result = await withBackoff(
    async () => {
      attempts++;
      if (attempts < 2) {
        throw new Error("503 Service Unavailable");
      }
      return "ok";
    },
    { retries: 2, baseDelayMs: 5, timeoutMs: 1000, label: "test" }
  );
  assert.equal(result, "ok");
  assert.equal(attempts, 2);

  let nonTransientAttempts = 0;
  await assert.rejects(
    () =>
      withBackoff(
        async () => {
          nonTransientAttempts++;
          throw new Error("400 Bad Request");
        },
        { retries: 2, baseDelayMs: 5, timeoutMs: 1000, label: "test" }
      ),
    /400 Bad Request/
  );
  assert.equal(nonTransientAttempts, 1);
});

test("getBrandCompleteness scores empty vs complete Brand profiles accurately", () => {
  const empty = getBrandCompleteness({ brandName: "My Brand" }, 0);
  assert.equal(empty.score, 0);
  assert.equal(empty.missing.length, 10);

  const full = getBrandCompleteness(
    {
      brandName: "VoltMax",
      countryHead: "Ali Khan",
      customerCareHead: "Sara Ahmed",
      logoUrl: "https://example.com/voltmax.png",
      about: "Tier 1 inverters",
      headOffice: "Lahore",
      website: "https://voltmax.com",
      socialLinks: ["https://x.com/voltmax"],
      warrantyUrl: "https://voltmax.com/warranty",
    },
    3
  );
  assert.equal(full.score, 100);
  assert.deepEqual(full.missing, []);
});

test("withBackoff retries transient errors and does not retry non-transient errors", async () => {
  assert.equal(isTransientError({ status: 429 }), true);
  assert.equal(isTransientError(new Error("403 Forbidden")), false);

  let attempts = 0;
  const result = await withBackoff(
    async () => {
      attempts++;
      if (attempts < 2) {
        throw new Error("503 Service Unavailable");
      }
      return "ok";
    },
    { retries: 2, baseDelayMs: 5, timeoutMs: 1000, label: "test" }
  );
  assert.equal(result, "ok");
  assert.equal(attempts, 2);

  let nonTransientAttempts = 0;
  await assert.rejects(
    () =>
      withBackoff(
        async () => {
          nonTransientAttempts++;
          throw new Error("400 Bad Request");
        },
        { retries: 2, baseDelayMs: 5, timeoutMs: 1000, label: "test" }
      ),
    /400 Bad Request/
  );
  assert.equal(nonTransientAttempts, 1);
});

test("getWriterCompleteness scores empty vs complete Writer profiles accurately", () => {
  const empty = getWriterCompleteness({});
  assert.equal(empty.score, 0);
  assert.equal(empty.missing.length, 6);

  const full = getWriterCompleteness({
    name: "Bilal Tariq",
    designation: "Solar Policy Analyst",
    pictureUrl: "https://example.com/bilal.jpg",
    bio: "Covers net metering and utility policy.",
    socialLinks: { linkedin: "https://linkedin.com/in/bilal" },
    articlesCount: 4,
  });
  assert.equal(full.score, 100);
  assert.deepEqual(full.missing, []);
});

test("withBackoff retries transient errors and does not retry non-transient errors", async () => {
  assert.equal(isTransientError({ status: 429 }), true);
  assert.equal(isTransientError(new Error("403 Forbidden")), false);

  let attempts = 0;
  const result = await withBackoff(
    async () => {
      attempts++;
      if (attempts < 2) {
        throw new Error("503 Service Unavailable");
      }
      return "ok";
    },
    { retries: 2, baseDelayMs: 5, timeoutMs: 1000, label: "test" }
  );
  assert.equal(result, "ok");
  assert.equal(attempts, 2);

  let nonTransientAttempts = 0;
  await assert.rejects(
    () =>
      withBackoff(
        async () => {
          nonTransientAttempts++;
          throw new Error("400 Bad Request");
        },
        { retries: 2, baseDelayMs: 5, timeoutMs: 1000, label: "test" }
      ),
    /400 Bad Request/
  );
  assert.equal(nonTransientAttempts, 1);
});
