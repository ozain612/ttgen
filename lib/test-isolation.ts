import assert from "node:assert";
import { createTtlCache } from "./ttl-cache";

async function main() {
  // The admin data cache must never mix two sheets: keying is per sheet id.
  const cache = createTtlCache<{ v: string }>(30_000);
  cache.set("sheet-A", { v: "A" });
  cache.set("sheet-B", { v: "B" });

  assert.deepStrictEqual(cache.get("sheet-A"), { v: "A" });
  assert.deepStrictEqual(cache.get("sheet-B"), { v: "B" });

  // Clearing one sheet must leave the other intact.
  cache.clear("sheet-A");
  assert.strictEqual(cache.get("sheet-A"), undefined);
  assert.deepStrictEqual(cache.get("sheet-B"), { v: "B" });

  cache.clear();
  assert.strictEqual(cache.get("sheet-B"), undefined);

  // ttl 0 means nothing is ever served from cache (no stale carry-over).
  const expired = createTtlCache<number>(0);
  expired.set("x", 1);
  assert.strictEqual(expired.get("x"), undefined);

  // Different keys never collide even with identical-looking values.
  const c2 = createTtlCache<string>(30_000);
  c2.set("a", "same");
  c2.set("b", "same");
  assert.strictEqual(c2.get("a"), "same");
  assert.strictEqual(c2.get("b"), "same");
  c2.clear("a");
  assert.strictEqual(c2.get("a"), undefined);
  assert.strictEqual(c2.get("b"), "same");

  console.log("test-isolation: ok (cache keyed per sheet, no cross-sheet reuse)");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
