// Plays out whole fair days with random button presses, following the same steps as app.js.
import test from "node:test";
import assert from "node:assert/strict";
import { employers, student } from "../data.js";
import { GO_BACK_AFTER, fit, makePlan } from "../planner.js";

const fits = Object.fromEntries(employers.map((e) => [e.id, fit(e, student)]));

function session(start, end) {
  const s = { order: null, pinned: [], out: [], here: null, later: {}, busier: {}, late: 0, visits: 0 };
  const map = (f) => Object.fromEntries(Object.entries(s.later).map(([id, l]) => [id, f(l)]));
  s.now = () => (s.here?.time ?? start) + s.late;
  s.plan = () => {
    const p = makePlan({
      seed: s.order, fits, start: s.now(), end, at: s.here?.id ?? null, pinned: s.pinned, exclude: s.out,
      byId: Object.fromEntries(employers.map((e) => [e.id, { ...e, line: e.line + (s.busier[e.id] ?? 0) }])),
      notBefore: map((l) => l.from), after: map((l) => l.stops),
    });
    s.order = p.order; s.pinned = s.pinned.filter((id) => !p.unplaced.includes(id));
    return p;
  };
  s.comeBack = (stop, why) => {
    s.here = { id: stop.id, time: stop.arrive }; s.late = 0;
    s.later[stop.id] = { from: stop.arrive + (why === "crowded" ? 20 : 30), stops: GO_BACK_AFTER };
    if (why === "crowded") s.busier[stop.id] = (s.busier[stop.id] ?? 0) + 1;
    s.order = s.order.filter((x) => x !== stop.id);
    s.pinned = [...new Set([...s.pinned, stop.id])];
  };
  s.talked = (stop) => {
    s.out.push(stop.id); s.here = { id: stop.id, time: stop.end }; s.late = 0; delete s.later[stop.id];
    for (const l of Object.values(s.later)) l.stops = Math.max(0, l.stops - 1);
    s.order = s.order.filter((x) => x !== stop.id);
  };
  return s;
}

for (const why of ["crowded", "closed"]) test(`${why}: with time to spare, you go back after at least three other stops`, () => {
  for (let start = 600; start <= 720; start += 30) for (const stay of [90, 120, 180]) {
    const s = session(start, Math.min(900, start + stay));
    const first = s.plan().stops[0];
    if (employers.find((e) => e.id === first.id).leaves < 900) continue; // covered below
    s.comeBack(first, why);
    const p = s.plan(), i = p.order.indexOf(first.id);
    assert.ok(i >= GO_BACK_AFTER, `${start}+${stay}: went back after ${i}`);
  }
});

test("short visits go back sooner instead of losing the booth", () => {
  const s = session(660, 720);
  const first = s.plan().stops[0];
  s.comeBack(first, "crowded");
  const i = s.plan().order.indexOf(first.id);
  assert.ok(i > 0 && i < GO_BACK_AFTER, `went back after ${i}`);
});

test("skipping a stop before a booth you're going back to doesn't break the plan", () => {
  const s = session(660, 780);
  const first = s.plan().stops[0];
  s.comeBack(first, "closed");
  const p = s.plan();
  s.out.push(p.order[0]);
  const q = s.plan();
  assert.ok(q.order.includes(first.id));
  assert.ok(q.order.length >= p.order.length - 1);
});

test("2,000 random fair days never produce an impossible plan", () => {
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (xs) => xs[Math.floor(rand() * xs.length)];
  for (let day = 0; day < 2000; day++) {
    const start = pick([600, 630, 660, 690, 720, 780]), end = Math.min(900, start + pick([45, 60, 90, 120, 180]));
    const s = session(start, end);
    let steps = 0;
    for (let p = s.plan(); p.stops.length; p = s.plan()) {
      assert.ok(++steps < 150, "never finished");
      let t = s.now();
      for (const x of p.stops) {
        assert.ok(x.arrive >= t + x.walk, "arrives before it could get there");
        assert.ok(x.end <= end && x.end <= employers.find((e) => e.id === x.id).leaves, "runs too long");
        assert.ok(x.arrive >= (s.later[x.id]?.from ?? 0), "goes back too soon");
        assert.ok(!s.out.includes(x.id), "repeats a finished stop");
        t = x.end;
      }
      assert.equal(new Set(p.order).size, p.order.length);
      const action = pick(["talked", "talked", "crowded", "closed", "skip", "late"]);
      if (action === "talked") s.talked(p.stops[0]);
      else if (action === "skip") { s.out.push(p.order[0]); s.pinned = s.pinned.filter((x) => x !== p.order[0]); }
      else if (action === "late") s.late += 10;
      else s.comeBack(p.stops[0], action);
    }
  }
});

test("a booth that packs up early is revisited before it leaves, even if that's sooner", () => {
  const s = session(720, 900);
  const first = s.plan().stops[0], { leaves } = employers.find((e) => e.id === first.id);
  assert.ok(leaves < 900);
  s.comeBack(first, "crowded");
  const again = s.plan().stops.find((x) => x.id === first.id);
  assert.ok(again && again.end <= leaves);
});

test("when there's no time at all to go back, the student is told", () => {
  const s = session(660, 705);
  const first = s.plan().stops[0];
  s.comeBack(first, "closed");
  assert.deepEqual(s.plan().unplaced, [first.id]);
});
