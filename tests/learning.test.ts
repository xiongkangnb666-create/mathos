import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { catalog } from "../content/curriculum";
import {
  emptyState,
  applyAction,
  mastery,
  grade,
  schedule,
  unlocked,
  dailyTasks,
  day,
} from "../src/lib/learning";
import { catalogSchema, validateRelations } from "../src/server/validation";
import katex from "katex";
import { stats } from "../src/lib/learning";
const at = new Date("2026-10-07T04:00:00Z");
test("long-running records retain lifetime totals with a bounded working set", () => {
  let s = emptyState("长期用户", at);
  const q = catalog.questions[0];
  for (let i = 0; i < 510; i++)
    s = applyAction(
      s,
      {
        kind: "answer",
        questionId: q.id,
        answer: q.answer,
        reaction: q.reactionAnswer,
        mode: "practice",
        errorType: "计算错误",
        hints: 0,
        revealed: false,
        eventId: randomUUID(),
      },
      catalog,
      at,
    );
  assert.equal(s.attempts.length, 500);
  assert.equal(stats(s, at).total, 510);
  assert.equal(s.metrics?.firstTotal, 1);
  const id = randomUUID();
  s = applyAction(s, { kind: "time", seconds: 30, eventId: id }, catalog, at);
  s = applyAction(s, { kind: "time", seconds: 30, eventId: id }, catalog, at);
  s = applyAction(
    s,
    { kind: "time", seconds: 30, eventId: randomUUID() },
    catalog,
    at,
  );
  assert.equal(s.sessions.length, 1);
  assert.equal(stats(s, at).seconds, 60);
});
test("complete catalog, unique IDs, valid dependencies and all LaTeX", () => {
  const c = catalogSchema.parse(catalog);
  validateRelations(c);
  assert.equal(c.topics.length, 14);
  assert.equal(c.questions.length, 42);
  assert(c.topics.every((t) => t.blocks.length === 22));
  assert.deepEqual(
    new Set(c.questions.map((q) => q.level)),
    new Set([1, 2, 3, 4, 5, 6, 7]),
  );
  const strings = [
    ...c.topics.flatMap((t) => t.blocks.map((b) => b.body)),
    ...c.questions.flatMap((q) => [
      q.prompt,
      ...q.hints,
      ...q.steps,
      q.fastest,
      q.alternative,
      q.pitfall,
      q.transfer,
    ]),
    ...c.formulas.map((f) => f.latex),
  ];
  for (const text of strings)
    for (const match of text.matchAll(/\$([^$]+)\$/g))
      assert.doesNotThrow(
        () =>
          katex.renderToString(match[1], {
            throwOnError: true,
            strict: "ignore",
          }),
        match[1],
      );
});
test("numeric grading accepts exact fractions and rejects expressions/injection", () => {
  const q = catalog.questions.find((q) => q.id === "taylor-1")!;
  assert(grade(q, "1/2"));
  assert(grade(q, "0.50000001"));
  assert(!grade(q, "1/0"));
  assert(!grade(q, "process.exit()"));
  assert(!grade(q, "0/0"));
});
test("learning loop: lesson -> mistake -> mastery -> due review -> unlock", () => {
  let s = emptyState("验收", at);
  const t = catalog.topics[0],
    q = catalog.questions[0];
  assert(!unlocked(s, catalog.topics[1], catalog, at));
  assert.throws(() =>
    applyAction(
      s,
      { kind: "lesson", topicId: catalog.topics[1].id, block: 1 },
      catalog,
      at,
    ),
  );
  for (let block = 0; block < t.blocks.length; block++) {
    if (t.blocks[block].kind === "question") {
      const target = catalog.questions.find(
        (q) => q.id === t.blocks[block].questionId,
      )!;
      s = applyAction(
        s,
        {
          kind: "answer",
          questionId: target.id,
          answer: target.answer,
          reaction: target.reactionAnswer,
          hints: 0,
          revealed: false,
          mode: "practice",
          errorType: "计算错误",
          eventId: randomUUID(),
        },
        catalog,
        at,
      );
    }
    s = applyAction(
      s,
      {
        kind: "lesson",
        topicId: t.id,
        block: block + 1,
        ...(t.blocks[block].kind === "recall" ? { recall: true } : {}),
      },
      catalog,
      at,
    );
  }
  assert(s.lessons[t.id].done);
  const wrong = {
    kind: "answer" as const,
    questionId: q.id,
    answer: "999",
    reaction: q.reactionAnswer,
    hints: 0,
    revealed: false,
    mode: "practice" as const,
    errorType: "计算错误",
    eventId: randomUUID(),
  };
  s = applyAction(s, wrong, catalog, at);
  assert.equal(s.mistakes[q.id].status, "未解决");
  const before = mastery(s, t, at);
  assert(
    dailyTasks(s, catalog, new Date(+at + 11 * 60000)).due.some(
      (r) => r.questionId === q.id,
    ),
  );
  const attemptCount = s.attempts.length;
  s = applyAction(s, wrong, catalog, at);
  assert.equal(s.attempts.length, attemptCount);
  for (let i = 0; i < 3; i++)
    s = applyAction(
      s,
      { ...wrong, answer: q.answer, mode: "review", eventId: randomUUID() },
      catalog,
      new Date(+at + (i + 1) * 86400000),
    );
  assert.equal(s.mistakes[q.id].status, "已掌握");
  assert(mastery(s, t, new Date(+at + 3 * 86400000)) > before);
  assert(unlocked(s, catalog.topics[1], catalog, new Date(+at + 3 * 86400000)));
  assert(
    mastery(s, t, new Date(+at + 100 * 86400000)) <
      mastery(s, t, new Date(+at + 3 * 86400000)),
  );
});
test("hint and answer reveals are server-recorded and reduce mastery", () => {
  const q = catalog.questions[0];
  let s = emptyState("验收", at);
  assert.throws(() =>
    applyAction(s, { kind: "reveal", questionId: q.id }, catalog, at),
  );
  for (let i = 0; i < 3; i++)
    s = applyAction(s, { kind: "hint", questionId: q.id }, catalog, at);
  s = applyAction(s, { kind: "reveal", questionId: q.id }, catalog, at);
  s = applyAction(
    s,
    {
      kind: "answer",
      questionId: q.id,
      answer: q.answer,
      reaction: q.reactionAnswer,
      hints: 0,
      revealed: false,
      mode: "practice",
      errorType: "计算错误",
      eventId: randomUUID(),
    },
    catalog,
    at,
  );
  assert.equal(s.attempts[0].hints, 3);
  assert(s.attempts[0].revealed);
  assert.equal(s.reviews[q.id].interval, 0);
  assert(mastery(s, catalog.topics[0], at) < 30);
});
test("spaced repetition grows and resets; Shanghai day boundary", () => {
  let r = {
    questionId: "q",
    topicId: "t",
    ...schedule(undefined, true, 0, at),
  };
  assert.equal(r.interval, 1);
  r = { ...r, ...schedule(r, true, 0, at) };
  assert.equal(r.interval, 3);
  r = { ...r, ...schedule(r, true, 0, at) };
  assert.equal(r.interval, 7);
  assert.equal(schedule(r, false, 0, at).interval, 0);
  assert.equal(schedule(r, true, 1, at).interval, 1);
  assert.equal(day(new Date("2026-10-07T16:01:00Z")), "2026-10-08");
});
test("content validation rejects dependency cycles and dangling links", () => {
  const c = structuredClone(catalog);
  c.topics[0].prerequisites = [c.topics[1].id];
  assert.throws(() => validateRelations(c));
  c.topics[0].prerequisites = [];
  c.questions[0].topicId = "missing";
  assert.throws(() => validateRelations(c));
});
