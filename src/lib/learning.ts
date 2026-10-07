import type { Action, Catalog, Question, StudyState, Topic } from "./types";
import { ensureMetrics, countAttempt, touch } from "./metrics";
import { planPace } from "./plan";
export const day = (at = new Date()) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);
export const emptyState = (name = "同学", now = new Date()): StudyState => ({
  version: 0,
  lessons: {},
  attempts: [],
  mistakes: {},
  reviews: {},
  drafts: {},
  favorites: [],
  sessions: [],
  plan: { days: 60, minutes: 35, start: day(now) },
  settings: { theme: "system", name },
});
export function grade(q: Question, answer: string) {
  if (!q.numeric) return answer.trim() === q.answer;
  const clean = answer.trim().replace(/−/g, "-");
  if (
    /^[+-]?(\d+(\.\d*)?|\.\d+)(\s*\/\s*[+-]?(\d+(\.\d*)?|\.\d+))?$/.test(clean)
  ) {
    const parts = clean.split("/").map(Number);
    const n = parts.length === 2 ? parts[0] / parts[1] : parts[0];
    return (
      Number.isFinite(n) &&
      Math.abs(n - Number(q.answer)) <=
        1e-7 * Math.max(1, Math.abs(Number(q.answer)))
    );
  }
  return false;
}
export function mastery(s: StudyState, t: Topic, now = new Date()) {
  const a = s.attempts.filter((x) => x.topicId === t.id).slice(-20),
    l = s.lessons[t.id];
  if (!a.length)
    return Math.round((l?.done ? 1 : (l?.block ?? 0) / t.blocks.length) * 18);
  const avg = (list: typeof a, fn: (x: (typeof a)[number]) => number) =>
    list.length ? list.reduce((n, x) => n + fn(x), 0) / list.length : 0;
  const first = a.filter(
      (x) =>
        x.mode !== "reaction" &&
        (x.first ??
          s.attempts.find((y) => y.questionId === x.questionId)?.id === x.id),
    ),
    basic = a.filter((x) => x.mode !== "reaction" && (x.level ?? 1) < 4),
    advanced = a.filter((x) => x.mode !== "reaction" && (x.level ?? 1) >= 4),
    review = a.filter((x) => x.mode === "review");
  const independence = (x: (typeof a)[number]) =>
    x.correct && !x.revealed ? Math.max(0.25, 1 - x.hints * 0.2) : 0;
  const evidence = s.metrics?.topic?.[t.id];
  const score =
    18 * (l?.done ? 1 : (l?.block ?? 0) / t.blocks.length) +
    8 * (l?.recallTotal ? l.recallCorrect / l.recallTotal : 0) +
    14 * avg(basic, independence) +
    14 * avg(advanced, independence) +
    18 * avg(a, (x) => +x.reactionCorrect) +
    16 *
      (evidence?.firstTotal
        ? evidence.firstCredit / evidence.firstTotal
        : avg(first, independence)) +
    12 * avg(review, independence);
  const elapsed = Math.max(0, (+now - +new Date(a.at(-1)!.at)) / 86400000),
    decay = Math.exp(-elapsed / Math.max(14, score));
  // Evidence ceiling prevents a single repeated item from establishing mastery.
  const breadth = new Set(
    a.filter((x) => x.correct && !x.revealed).map((x) => x.questionId),
  ).size;
  return Math.min(breadth < 2 ? 69 : 100, Math.round(score * decay));
}
export function masteryLabel(n: number) {
  return n < 30
    ? "陌生"
    : n < 50
      ? "初步理解"
      : n < 70
        ? "需要强化"
        : n < 85
          ? "基本掌握"
          : n < 95
            ? "熟练"
            : "高熟练度";
}
export function unlocked(
  s: StudyState,
  t: Topic,
  c: Catalog,
  now = new Date(),
) {
  return (
    !!s.lessons[t.id] ||
    t.prerequisites.every(
      (id) =>
        mastery(
          s,
          c.topics.find((x) => x.id === id)!,
          now,
        ) >= 70,
    )
  );
}
export function schedule(
  previous: StudyState["reviews"][string] | undefined,
  correct: boolean,
  hints: number,
  now: Date,
  revealed = false,
) {
  const intervals = [1, 3, 7, 14, 30, 60];
  const strong = correct && hints === 0 && !revealed;
  const stage = strong ? Math.min((previous?.stage ?? -1) + 1, 5) : 0;
  const interval = strong ? intervals[stage] : correct && !revealed ? 1 : 0;
  return {
    stage,
    interval,
    due: new Date(
      +now + (interval ? interval * 86400000 : 10 * 60000),
    ).toISOString(),
    lastCorrect: correct,
  };
}
export function applyAction(
  s: StudyState,
  a: Action,
  c: Catalog,
  now = new Date(),
): StudyState {
  const next = structuredClone(s),
    at = now.toISOString(),
    metrics = ensureMetrics(next);
  if (a.kind === "lesson") {
    const t = c.topics.find((x) => x.id === a.topicId);
    if (!t) throw new Error("知识点不存在");
    if (!unlocked(s, t, c, now))
      throw new Error("请先完成前置知识点训练并达到 70% 掌握度");
    const old = next.lessons[t.id] ?? {
      block: 0,
      done: false,
      recallCorrect: 0,
      recallTotal: 0,
      updatedAt: at,
    };
    if (a.block > old.block + 1) throw new Error("请依次学习");
    if (a.block > old.block) {
      const block = t.blocks[old.block];
      const wasRecall = block?.kind === "recall";
      if (wasRecall && a.recall === undefined)
        throw new Error("请先完成主动回忆");
      if (
        block?.kind === "question" &&
        !metrics.seen.includes(block.questionId!) &&
        !s.attempts.some(
          (x) => x.questionId === block.questionId && x.mode !== "reaction",
        )
      )
        throw new Error("请先完成当前练习");
      next.lessons[t.id] = {
        ...old,
        block: Math.max(old.block, a.block),
        done: old.done || a.block >= t.blocks.length,
        recallCorrect: old.recallCorrect + (wasRecall && a.recall ? 1 : 0),
        recallTotal: old.recallTotal + (wasRecall ? 1 : 0),
        updatedAt: at,
      };
    }
  } else if (a.kind === "answer") {
    if (next.attempts.some((x) => x.id === a.eventId)) return next;
    const q = c.questions.find((x) => x.id === a.questionId);
    if (!q) throw new Error("题目不存在");
    const draft = next.drafts[q.id] ?? { hints: 0, revealed: false };
    const hints = draft.hints,
      revealed = draft.revealed;
    const correct =
      a.mode === "reaction"
        ? a.reaction === q.reactionAnswer
        : grade(q, a.answer);
    const attempt = {
      id: a.eventId,
      questionId: q.id,
      topicId: q.topicId,
      answer: a.answer,
      correct,
      reactionCorrect: a.reaction === q.reactionAnswer,
      hints,
      revealed,
      mode: a.mode,
      level: q.level,
      errorType: a.errorType,
      at,
    };
    countAttempt(metrics, attempt);
    next.attempts.push(attempt);
    const retained: typeof next.attempts = [];
    const seen: Record<string, number> = {};
    for (let i = next.attempts.length - 1; i >= 0; i--) {
      const row = next.attempts[i];
      seen[row.topicId] = (seen[row.topicId] ?? 0) + 1;
      if (i >= next.attempts.length - 500 || seen[row.topicId] <= 20)
        retained.push(row);
    }
    next.attempts = retained.reverse();
    const old = next.mistakes[q.id];
    if (!correct)
      next.mistakes[q.id] = {
        questionId: q.id,
        errors: (old?.errors ?? 0) + 1,
        streak: 0,
        status: "未解决",
        lastAnswer: a.answer,
        errorType: a.errorType,
        lastAt: at,
      };
    else if (old && a.mode !== "reaction") {
      const streak =
        hints === 0 && !revealed && attempt.reactionCorrect
          ? old.streak + 1
          : 0;
      next.mistakes[q.id] = {
        ...old,
        streak,
        status: streak >= 3 ? "已掌握" : "正在巩固",
        lastAt: at,
      };
    }
    next.reviews[q.id] = {
      questionId: q.id,
      topicId: q.topicId,
      ...schedule(
        next.reviews[q.id],
        correct && attempt.reactionCorrect,
        hints,
        now,
        revealed,
      ),
    };
    if (a.mode !== "reaction") delete next.drafts[q.id];
  } else if (a.kind === "hint" || a.kind === "reveal") {
    if (!c.questions.some((x) => x.id === a.questionId))
      throw new Error("题目不存在");
    const d = next.drafts[a.questionId] ?? { hints: 0, revealed: false };
    if (a.kind === "reveal" && d.hints < 3)
      throw new Error("请先逐层查看三个提示");
    next.drafts[a.questionId] = {
      hints: a.kind === "hint" ? Math.min(3, d.hints + 1) : d.hints,
      revealed: a.kind === "reveal" || d.revealed,
    };
  } else if (a.kind === "favorite") {
    next.favorites = next.favorites.includes(a.id)
      ? next.favorites.filter((x) => x !== a.id)
      : [...next.favorites, a.id];
  } else if (a.kind === "settings")
    next.settings = { theme: a.theme, name: a.name };
  else if (a.kind === "plan")
    next.plan = { days: a.days, minutes: a.minutes, start: day(now) };
  else if (a.kind === "time" && !next.timeEvents?.includes(a.eventId)) {
    const date = day(now),
      existing = next.sessions.find((x) => x.date === date);
    if (existing) existing.seconds += a.seconds;
    else next.sessions.push({ id: a.eventId, date, seconds: a.seconds });
    touch(metrics, date).seconds += a.seconds;
    next.timeEvents = [...(next.timeEvents ?? []), a.eventId].slice(-100);
  } else if (a.kind === "diagnose" && next.mistakes[a.questionId])
    next.mistakes[a.questionId].errorType = a.errorType;
  if (a.kind === "lesson") touch(metrics, day(now));
  next.version++;
  return next;
}
export function dailyTasks(s: StudyState, c: Catalog, now = new Date()) {
  const due = Object.values(s.reviews)
    .filter((x) => +new Date(x.due) <= +now)
    .sort((a, b) => a.due.localeCompare(b.due));
  const weak = c.topics
    .filter(
      (t) =>
        s.attempts.some((a) => a.topicId === t.id) && mastery(s, t, now) < 70,
    )
    .sort((a, b) => mastery(s, a, now) - mastery(s, b, now));
  const learn = c.topics.find(
    (t) => !s.lessons[t.id]?.done && unlocked(s, t, c, now),
  );
  const reinforce = c.topics.find(
    (t) =>
      s.lessons[t.id]?.done &&
      mastery(s, t, now) < 70 &&
      unlocked(s, t, c, now),
  );
  const pace = planPace(s, c, now);
  const candidateTopics = [
    ...weak,
    ...(learn ? [learn] : []),
    ...(reinforce ? [reinforce] : []),
    ...c.topics.filter((t) => unlocked(s, t, c, now)),
  ];
  const pool = [...new Set(candidateTopics.map((t) => t.id))].flatMap((id) =>
    c.questions.filter((q) => q.topicId === id),
  );
  const completedToday = [
    ...new Set(
      s.attempts
        .filter(
          (a) => a.mode !== "reaction" && day(new Date(a.at)) === day(now),
        )
        .map((a) => a.questionId),
    ),
  ];
  const training = [
    ...new Set([...completedToday, ...pool.map((q) => q.id)]),
  ].slice(0, pace.practiceGoal);
  return {
    pace,
    training,
    due,
    weak,
    learn,
    reinforce,
    next: due.length
      ? { view: "review", id: due[0].questionId }
      : weak.length
        ? { view: "bank", id: weak[0].id }
        : learn
          ? { view: "learn", id: learn.id }
          : reinforce
            ? { view: "bank", id: reinforce.id }
            : { view: "bank", id: c.topics[0].id },
  };
}
export function stats(s: StudyState, now = new Date()) {
  const today = day(now),
    m = ensureMetrics(structuredClone(s)),
    todayData = m.daily[today],
    rate = (correct: number, total: number) =>
      total ? Math.round((correct / total) * 100) : 0;
  const dates = new Set(Object.keys(m.daily));
  let streak = 0;
  const current = new Date(now);
  if (!dates.has(day(current))) current.setUTCDate(current.getUTCDate() - 1);
  while (dates.has(day(current))) {
    streak++;
    current.setUTCDate(current.getUTCDate() - 1);
  }
  const weekAgo = day(new Date(+now - 6 * 86400000));
  return {
    total: m.total,
    today: todayData?.attempts ?? 0,
    accuracy: rate(m.correct, m.total),
    todayAccuracy: rate(todayData?.correct ?? 0, todayData?.attempts ?? 0),
    firstAccuracy: rate(m.firstCorrect, m.firstTotal),
    reviewAccuracy: rate(m.reviewCorrect, m.reviewTotal),
    reaction: rate(m.reactionCorrect, m.reactionTotal),
    hintRate: rate(m.hinted, m.total),
    seconds: Object.values(m.daily).reduce((n, d) => n + d.seconds, 0),
    todaySeconds: todayData?.seconds ?? 0,
    weekSeconds: Object.entries(m.daily)
      .filter(([date]) => date >= weekAgo)
      .reduce((n, [, d]) => n + d.seconds, 0),
    streak,
  };
}
