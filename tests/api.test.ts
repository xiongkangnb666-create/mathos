import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { catalog } from "../content/curriculum";
import type { StudyState } from "../src/lib/types";
const base = process.env.MATHOS_TEST_URL;
test(
  "running server: signup/login -> complete lesson -> mistake -> review -> persistence and account isolation",
  { skip: !base },
  async () => {
    let cookie = "";
    const email = `qa-${randomUUID()}@mathos.local`,
      password = "MathOS-test-2026!";
    async function call(path: string, data?: unknown, session = cookie) {
      const r = await fetch(`${base}${path}`, {
        method: data ? "POST" : "GET",
        headers: {
          cookie: session,
          ...(data ? { "Content-Type": "application/json" } : {}),
        },
        ...(data ? { body: JSON.stringify(data) } : {}),
      });
      if (r.headers.get("set-cookie"))
        cookie = r.headers.get("set-cookie")!.split(";")[0];
      return { status: r.status, data: await r.json() };
    }
    assert.equal((await call("/api/state")).status, 401);
    assert.equal(
      (
        await call("/api/auth", {
          op: "signup",
          email,
          password,
          name: "验收用户",
        })
      ).status,
      200,
    );
    const userA = cookie;
    assert((await call("/api/state")).data.state.version === 0);
    const publicContent = (await call("/api/content")).data;
    assert(!("answer" in publicContent.questions[0]));
    const t = catalog.topics[0];
    for (let block = 0; block < t.blocks.length; block++) {
      if (t.blocks[block].kind === "question") {
        const q = catalog.questions.find(
          (q) => q.id === t.blocks[block].questionId,
        )!;
        const r = await call("/api/action", {
          kind: "answer",
          questionId: q.id,
          answer: q.answer,
          reaction: q.reactionAnswer,
          mode: "practice",
          errorType: "计算错误",
          eventId: randomUUID(),
        });
        assert.equal(r.status, 200);
      }
      const r = await call("/api/action", {
        kind: "lesson",
        topicId: t.id,
        block: block + 1,
        ...(t.blocks[block].kind === "recall" ? { recall: true } : {}),
      });
      assert.equal(r.status, 200, JSON.stringify(r.data));
    }
    assert((await call("/api/state")).data.state.lessons.sequence.done);
    const wrong = await call("/api/action", {
      kind: "answer",
      questionId: "sequence-1",
      answer: "99",
      reaction: 0,
      mode: "practice",
      errorType: "计算错误",
      eventId: randomUUID(),
    });
    assert.equal(wrong.status, 200);
    assert(!wrong.data.result.correct);
    assert(wrong.data.state.mistakes["sequence-1"]);
    assert(wrong.data.state.reviews["sequence-1"]);
    const before = wrong.data.mastery;
    const review = await call("/api/action", {
      kind: "answer",
      questionId: "sequence-1",
      answer: "2",
      reaction: catalog.questions[0].reactionAnswer,
      mode: "review",
      errorType: "计算错误",
      eventId: randomUUID(),
    });
    assert(review.data.result.correct);
    assert(review.data.mastery > before);
    await call("/api/auth", { op: "logout" });
    assert.equal((await call("/api/state", undefined, userA)).status, 401);
    await call("/api/auth", { op: "login", email, password });
    const restored: StudyState = (await call("/api/state")).data.state;
    assert(restored.lessons.sequence.done);
    assert.equal(restored.mistakes["sequence-1"].streak, 1);
    const saved = cookie;
    assert.equal((await call("/api/admin")).status, 403);
    assert.equal(
      (
        await call("/api/auth", {
          op: "signup",
          email: `qa-${randomUUID()}@mathos.local`,
          password,
          name: "另一个用户",
        })
      ).status,
      200,
    );
    assert.deepEqual((await call("/api/state")).data.state.attempts, []);
    assert.equal(
      (await call("/api/state", undefined, saved)).data.state.attempts.length,
      4,
    );
    const tamper = await call("/api/action", {
      kind: "answer",
      questionId: "sequence-1",
      answer: "2",
      reaction: 0,
      mode: "practice",
      errorType: "计算错误",
      eventId: randomUUID(),
      userId: "other",
    });
    assert.equal(tamper.status, 200);
    assert.equal((await call("/api/state")).data.state.attempts.length, 1);
    await call("/api/auth", { op: "logout" });
  },
);
