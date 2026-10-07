import type { Catalog, StudyState } from "./types";
import { day } from "./learning";
export function planPace(s: StudyState, c: Catalog, now = new Date()) {
  const elapsed = Math.max(
    0,
    Math.floor((+new Date(day(now)) - +new Date(s.plan.start)) / 86400000),
  );
  const index = Math.min(elapsed + 1, s.plan.days),
    expected = Math.min(
      c.topics.length,
      Math.ceil((index * c.topics.length) / s.plan.days),
    ),
    done = Object.values(s.lessons).filter((l) => l.done).length;
  return {
    index,
    expected,
    done,
    behind: Math.max(0, expected - done),
    remaining: Math.max(0, s.plan.days - elapsed - 1),
    practiceGoal: Math.max(3, Math.ceil(s.plan.minutes / 8)),
  };
}
