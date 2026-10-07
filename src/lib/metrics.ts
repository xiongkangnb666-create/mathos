import type { Attempt, Metrics, StudyState } from "./types";
import { day } from "./learning";
const fresh = (): Metrics => ({
  total: 0,
  correct: 0,
  firstTotal: 0,
  firstCorrect: 0,
  reviewTotal: 0,
  reviewCorrect: 0,
  reactionTotal: 0,
  reactionCorrect: 0,
  hinted: 0,
  seen: [],
  daily: {},
  topic: {},
});
export function touch(m: Metrics, date: string) {
  return (
    m.daily[date] ?? (m.daily[date] = { attempts: 0, correct: 0, seconds: 0 })
  );
}
export function countAttempt(m: Metrics, a: Attempt) {
  const d = touch(m, day(new Date(a.at)));
  m.reactionTotal++;
  m.reactionCorrect += +a.reactionCorrect;
  if (a.mode === "reaction") return;
  const first = !m.seen.includes(a.questionId);
  if (first) {
    m.seen.push(a.questionId);
    m.firstTotal++;
    m.firstCorrect += +a.correct;
    const topic =
      (m.topic ?? (m.topic = {}))[a.topicId] ??
      (m.topic![a.topicId] = { firstTotal: 0, firstCredit: 0 });
    topic.firstTotal++;
    topic.firstCredit +=
      a.correct && !a.revealed ? Math.max(0.25, 1 - a.hints * 0.2) : 0;
  }
  a.first = first;
  m.total++;
  m.correct += +a.correct;
  m.hinted += +(a.hints > 0);
  d.attempts++;
  d.correct += +a.correct;
  if (a.mode === "review") {
    m.reviewTotal++;
    m.reviewCorrect += +a.correct;
  }
}
export function ensureMetrics(s: StudyState) {
  const grouped = new Map<string, StudyState["sessions"][number]>();
  for (const row of s.sessions) {
    const old = grouped.get(row.date);
    if (old) old.seconds += row.seconds;
    else grouped.set(row.date, { ...row });
  }
  s.sessions = [...grouped.values()];
  if (s.metrics) {
    if (!s.metrics.topic) {
      s.metrics.topic = {};
      for (const a of s.attempts.filter((a) => a.first)) {
        const t =
          s.metrics.topic[a.topicId] ??
          (s.metrics.topic[a.topicId] = { firstTotal: 0, firstCredit: 0 });
        t.firstTotal++;
        t.firstCredit +=
          a.correct && !a.revealed ? Math.max(0.25, 1 - a.hints * 0.2) : 0;
      }
    }
    return s.metrics;
  }
  const m = fresh();
  for (const a of s.attempts) countAttempt(m, a);
  for (const session of s.sessions)
    touch(m, session.date).seconds += session.seconds;
  for (const l of Object.values(s.lessons))
    touch(m, day(new Date(l.updatedAt)));
  s.metrics = m;
  return m;
}
