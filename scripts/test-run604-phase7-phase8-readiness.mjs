import assert from "node:assert/strict";
import { rankCrossVertical, interleaveByRelevance } from "../lib/search/unified-search-engine.ts";
import { evaluateRanking, ndcgAtK, verticalExposureGap } from "../lib/discovery/ranking-evaluation.ts";
import fs from "node:fs";

const docs = [
  { id: "p1", kind: "post", title: "Green farming", authorId: "u1", visibility: "public" },
  { id: "p2", kind: "post", title: "Green farming tips", authorId: "u2", visibility: "public" },
  { id: "m1", kind: "marketplace", title: "Green farming tools", authorId: "u3", visibility: "public" },
  { id: "e1", kind: "event", title: "Green farming workshop", authorId: "u4", visibility: "public" },
  { id: "blocked", kind: "service", title: "Green farming service", authorId: "blocked-user", visibility: "public" },
];
const ctx = { viewerId: "viewer", blockedIds: new Set(["blocked-user"]), mutedIds: new Set(), deletedOrSuspendedIds: new Set() };
const ranked = rankCrossVertical(docs, "green farming", ctx, { limit: 10, maxPerKind: 1 });
assert.equal(ranked.length, 3);
assert.equal(new Set(ranked.map(x => x.kind)).size, 3);
assert.ok(!ranked.some(x => x.id === "blocked"));
assert.ok(ranked.every(x => x.relevance > 0));

const metrics = evaluateRanking({
  ranked: [
    { id: "a", relevant: true, vertical: "post", rank: 1 },
    { id: "b", relevant: false, vertical: "post", rank: 2 },
    { id: "c", relevant: true, vertical: "event", rank: 3 },
    { id: "d", relevant: true, vertical: "marketplace", rank: 4 },
  ],
  totalRelevant: 3,
  k: 4,
});
assert.equal(metrics.precisionAtK, 0.75);
assert.equal(metrics.recallAtK, 1);
assert.ok(metrics.ndcgAtK > 0 && metrics.ndcgAtK <= 1);
assert.ok(metrics.verticalExposureGap > 0);
assert.equal(metrics.sampleSize, 4);

const universal = fs.readFileSync("lib/domains/adapters/universal-search.ts", "utf8");
assert.match(universal, /Continue through every requested vertical/);
assert.match(universal, /Bounded round-robin exposure/);
assert.match(universal, /interleaveByRelevance\(byCategory/);
assert.doesNotMatch(universal, /orderedCategories/);
const readiness = fs.readFileSync("lib/navigation/service-readiness.ts", "utf8");
const registry = fs.readFileSync("lib/navigation/service-registry.ts", "utf8");
assert.match(readiness, /ECOSYSTEM_SERVICES\.map/);
assert.match(readiness, /accountableTeam/);
assert.match(readiness, /supportQueue/);
assert.match(readiness, /activationEvidence/);
assert.match(readiness, /validateServiceReadinessCoverage/);
assert.match(registry, /COMING_SOON/);

// --- Audit additions: behavioural ordering, dedupe and metric-correctness tests ---
{
  // The single most relevant item overall must rank first even when its vertical sorts last alphabetically.
  const buckets = new Map([
    ["event", [{ id: "e1", s: 2 }, { id: "e2", s: 1 }]],
    ["service", [{ id: "s1", s: 9 }, { id: "s2", s: 8 }]],
  ]);
  const out = interleaveByRelevance(buckets, (x) => x.s, { limit: 4 });
  assert.deepEqual(out.map((x) => x.id), ["s1", "e1", "s2", "e2"]);
  // Per-bucket bound keeps a dense vertical from monopolising the page.
  const dense = new Map([["post", Array.from({ length: 10 }, (_, i) => ({ id: `p${i}`, s: 100 - i }))], ["event", [{ id: "e1", s: 1 }]]]);
  const bounded = interleaveByRelevance(dense, (x) => x.s, { limit: 6, maxPerBucket: 3 });
  assert.equal(bounded.filter((x) => x.id.startsWith("p")).length, 3);
  assert.ok(bounded.some((x) => x.id === "e1"));
  // A duplicate must be skipped without ending the walk while other results remain.
  const dup = new Map([["a", [{ id: "x", s: 5 }, { id: "x", s: 4 }, { id: "y", s: 3 }]]]);
  const deduped = interleaveByRelevance(dup, (x) => x.s, { limit: 5, identity: (x) => x.id });
  assert.deepEqual(deduped.map((x) => x.id), ["x", "y"]);
  assert.deepEqual(interleaveByRelevance(new Map(), () => 0, { limit: 5 }), []);
  // Same input, same output (deterministic tie-break).
  const tie = () => interleaveByRelevance(new Map([["b", [{ id: "b1", s: 1 }]], ["a", [{ id: "a1", s: 1 }]]]), (x) => x.s, { limit: 2 }).map((x) => x.id);
  assert.deepEqual(tie(), ["a1", "b1"]);
  assert.deepEqual(tie(), tie());

  // Relevance ordering end-to-end through rankCrossVertical.
  const mixed = [
    { id: "ev", kind: "event", title: "farm day", authorId: "u9", visibility: "public" },
    { id: "sv", kind: "service", title: "green farming", authorId: "u8", visibility: "public" },
  ];
  const top = rankCrossVertical(mixed, "green farming", ctx, { limit: 5, maxPerKind: 5 });
  assert.equal(top[0].id, "sv");
  assert.ok(top[0].relevance >= top[top.length - 1].relevance);

  // NDCG must penalise relevant items the ranker failed to return.
  const partial = [{ id: "a", relevant: true, vertical: "post", rank: 1 }];
  assert.equal(ndcgAtK(partial, 5), 1);
  assert.ok(ndcgAtK(partial, 5, 3) < 1);
  // Metrics honour declared rank order rather than array order.
  const shuffled = [
    { id: "b", relevant: false, vertical: "post", rank: 2 },
    { id: "a", relevant: true, vertical: "post", rank: 1 },
  ];
  assert.equal(evaluateRanking({ ranked: shuffled, totalRelevant: 1, k: 1 }).precisionAtK, 1);
  // A vertical with matches but zero exposure widens the gap.
  const skew = [{ id: "a", relevant: true, vertical: "post", rank: 1 }, { id: "b", relevant: true, vertical: "post", rank: 2 }];
  assert.equal(verticalExposureGap(skew, 2), 0);
  assert.equal(verticalExposureGap(skew, 2, ["post", "event"]), 1);
}
console.log("RUN604 Phase 7/8 executable contracts: PASS (incl. audit behavioural tests)");
