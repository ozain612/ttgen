import assert from "node:assert";
import {
  DEFAULT_CLASSES,
  DEFAULT_FIXED_PERIODS,
  DEFAULT_PERIODS,
  seedClassRows,
  seedFixedPeriodRows,
  seedPeriodRows,
} from "./defaults";
import { ensureSheet } from "./ensure-sheet";

async function main() {
  // 48 classes: 1A..12D, named "Class 1A" .. "Class 12D".
  assert.strictEqual(DEFAULT_CLASSES.length, 48);
  assert.strictEqual(DEFAULT_CLASSES[0].id, "1A");
  assert.strictEqual(DEFAULT_CLASSES[0].name, "Class 1A");
  assert.strictEqual(DEFAULT_CLASSES[47].id, "12D");
  assert.strictEqual(DEFAULT_CLASSES[47].name, "Class 12D");
  assert.strictEqual(new Set(DEFAULT_CLASSES.map((c) => c.id)).size, 48);

  // 8 plain periods P1..P8; fixed blocks live in FixedPeriods (CCA on Saturday P1/P2).
  assert.strictEqual(DEFAULT_PERIODS.length, 8);
  assert.deepStrictEqual(
    DEFAULT_PERIODS.map((p) => p.id),
    ["P1", "P2", "P3", "P4", "P5", "P6", "P7", "P8"]
  );
  assert.deepStrictEqual(
    DEFAULT_PERIODS.map((p) => p.fixedDay),
    [null, null, null, null, null, null, null, null]
  );
  assert.deepStrictEqual(
    DEFAULT_FIXED_PERIODS.map((f) => [f.name, f.day, f.periodId]),
    [
      ["CCA", "Saturday", "P1"],
      ["CCA", "Saturday", "P2"],
    ]
  );

  // Seed rows match the defaults and leave fixed_day blank.
  assert.deepStrictEqual(seedClassRows()[0], ["1A", "Class 1A"]);
  assert.deepStrictEqual(seedPeriodRows()[2], ["P3", "10:20", "11:00", ""]);
  assert.deepStrictEqual(seedPeriodRows()[0], ["P1", "09:00", "09:40", ""]);
  assert.deepStrictEqual(seedFixedPeriodRows()[0], ["CCA", "CCA", "Saturday", "P1"]);

  // First sign-in creates one sheet; later sign-ins reuse it.
  let creates = 0;
  const create = async () => {
    creates++;
    return "sheet-1";
  };

  const first = await ensureSheet(async () => null, create);
  assert.strictEqual(first, "sheet-1");
  assert.strictEqual(creates, 1);

  const second = await ensureSheet(async () => "sheet-1", create);
  assert.strictEqual(second, "sheet-1");
  assert.strictEqual(creates, 1, "existing sheet must not be re-created");

  console.log("test-setup: ok (48 classes, 8 periods, sheet reused)");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
