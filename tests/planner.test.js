import test from "node:test";
import assert from "node:assert/strict";
import { employers, student } from "../data.js";
import { fit, makePlan, route, schedule, waitAt, boothAt } from "../planner.js";

const byId = Object.fromEntries(employers.map((e) => [e.id, e]));
const fitsFor = (o) => Object.fromEntries(employers.map((e) => [e.id, fit(e, student, o)]));
const base = { byId, start: 660, end: 750, at: null, fits: fitsFor({}) };

test("every plan fits its window and never overlaps, for all arrival times and lengths", () => {
  for (let start = 600; start <= 810; start += 30) for (const len of [45, 60, 90, 120, 180]) {
    const end = Math.min(900, start + len);
    const { stops } = makePlan({ ...base, start, end });
    assert.ok(stops.length > 0, `empty plan at ${start} for ${len}`);
    let t = start;
    for (const s of stops) {
      assert.ok(s.arrive >= t); assert.ok(s.end <= end); assert.ok(s.end <= byId[s.id].leaves);
      t = s.end;
    }
    assert.equal(new Set(stops.map((s) => s.id)).size, stops.length);
  }
});

test("suggestions never include an employer that can't hire the student", () => {
  const fits = fitsFor({ sponsorship: true });
  const { order } = makePlan({ ...base, fits, end: 840 });
  for (const id of order) {
    assert.equal(byId[id].type, "Internship");
    assert.notEqual(byId[id].sponsors, "no");
  }
});

test("a missing major lowers the match but doesn't rule an employer out", () => {
  const f = fit(byId.C7, student);
  assert.equal(f.blockers.length, 0);
  assert.ok(f.checks.length > 0);
});

test("an employer the student adds is kept, even if it bumps a suggestion", () => {
  const seed = makePlan(base).order;
  const added = employers.find((e) => !seed.includes(e.id) && e.line === 5).id;
  const next = makePlan({ ...base, seed, pinned: [added] });
  assert.ok(next.order.includes(added));
  assert.ok(next.stops.at(-1).end <= base.end);
});

test("an added employer that can't fit is reported", () => {
  const p = makePlan({ ...base, start: 780, end: 840, pinned: ["B5"] }); // B5 leaves at 12:30
  assert.deepEqual(p.unplaced, ["B5"]);
});

test("running late keeps the remaining stops in the same order", () => {
  const seed = makePlan(base).order;
  const kept = makePlan({ ...base, seed, start: 675 }).order.filter((id) => seed.includes(id));
  assert.deepEqual(kept, seed.filter((id) => kept.includes(id)));
});

test("skipped employers stay out", () => {
  const seed = makePlan(base).order;
  assert.ok(!makePlan({ ...base, seed, exclude: [seed[0]] }).order.includes(seed[0]));
});

test("lines peak at noon", () => {
  assert.ok(waitAt(byId.A1, 720) > waitAt(byId.A1, 600));
  assert.ok(waitAt(byId.A1, 720) > waitAt(byId.A1, 840));
});

test("routes stay in the aisles instead of cutting through booths", () => {
  for (const a of [null, ...employers.map((e) => e.id)]) for (const b of employers) {
    const p = route(a, b.id);
    for (let i = 1; i < p.length; i++) {
      const [q, r] = [p[i - 1], p[i]];
      assert.ok(q.x === r.x || q.y === r.y);
      for (const e of employers) {
        const k = boothAt(e.id);
        const hit = Math.max(q.x, r.x) > k.x && Math.min(q.x, r.x) < k.x + k.w && Math.max(q.y, r.y) > k.y && Math.min(q.y, r.y) < k.y + k.h;
        assert.ok(!hit, `${a}->${b.id} crosses ${e.id}`);
      }
    }
  }
});

test("an empty order schedules to nothing", () => assert.deepEqual(schedule([], base), []));

test("a stop to come back to waits its turn, and others fill the gap", () => {
  const seed = makePlan(base).order, [first, ...rest] = seed;
  const p = makePlan({ ...base, seed: rest, pinned: [first], start: 661, at: first, notBefore: { [first]: 691 } });
  const i = p.order.indexOf(first);
  assert.ok(i > 0, "someone else should come first");
  assert.ok(p.stops[i].arrive >= 691);
  assert.ok(p.stops.at(-1).end <= base.end);
});

test("a stop with no time left to come back to is reported", () => {
  const p = makePlan({ ...base, pinned: ["E1"], notBefore: { E1: 745 } });
  assert.deepEqual(p.unplaced, ["E1"]);
});
