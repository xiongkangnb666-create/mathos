import { z } from "zod";
import { errorTypes } from "../lib/types";
const id = z.string().min(1).max(100),
  eventId = z.string().uuid();
export const authSchema = z.object({
  op: z.enum(["signup", "login", "logout", "reset", "password"]),
  email: z.email().max(254).optional(),
  password: z.string().min(12, "密码至少 12 位").max(128).optional(),
  name: z.string().trim().min(1).max(40).optional(),
});
export const actionSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("lesson"),
    topicId: id,
    block: z.number().int().min(0).max(1000),
    recall: z.boolean().optional(),
  }),
  z.object({
    kind: z.literal("answer"),
    questionId: id,
    answer: z.string().max(1000),
    reaction: z.number().int().min(-1).max(10),
    hints: z.number().int().min(0).max(3).default(0),
    revealed: z.boolean().default(false),
    mode: z.enum(["practice", "review", "reaction", "exam"]),
    errorType: z.enum(errorTypes),
    eventId,
  }),
  z.object({ kind: z.literal("hint"), questionId: id }),
  z.object({ kind: z.literal("reveal"), questionId: id }),
  z.object({ kind: z.literal("favorite"), id }),
  z.object({
    kind: z.literal("settings"),
    name: z.string().trim().min(1).max(40),
    theme: z.enum(["light", "dark", "system"]),
  }),
  z.object({
    kind: z.literal("plan"),
    days: z.number().int().min(7).max(365),
    minutes: z.number().int().min(10).max(240),
  }),
  z.object({
    kind: z.literal("time"),
    seconds: z.number().int().min(1).max(60),
    eventId,
  }),
  z.object({
    kind: z.literal("diagnose"),
    questionId: id,
    errorType: z.enum(errorTypes),
  }),
]);
const block = z.object({
  id,
  kind: z.enum([
    "text",
    "intuition",
    "formula",
    "warning",
    "example",
    "question",
    "visualization",
    "recall",
    "summary",
  ]),
  title: z.string().min(1).max(200),
  body: z.string().min(1).max(20000),
  questionId: id.optional(),
  visual: z
    .enum(["limit", "sequence", "squeeze", "continuity", "taylor", "sides"])
    .optional(),
});
export const catalogSchema = z.object({
  topics: z
    .array(
      z.object({
        id,
        title: z.string().min(1).max(100),
        order: z.number().int(),
        chapterId: id,
        prerequisites: z.array(id),
        cue: z.string().min(1),
        minutes: z.number().int().min(1),
        blocks: z.array(block).min(1).max(1000),
      }),
    )
    .min(1)
    .max(1000),
  questions: z
    .array(
      z.object({
        id,
        topicId: id,
        typeId: id,
        level: z.number().int().min(1).max(7),
        prompt: z.string().min(1),
        options: z.array(z.string()).optional(),
        answer: z.string().min(1),
        numeric: z.boolean().optional(),
        reaction: z.array(z.string()).min(2),
        reactionAnswer: z.number().int().min(0),
        hints: z.array(z.string().min(1)).length(3),
        translation: z.string().min(1),
        breakthrough: z.string().min(1),
        steps: z.array(z.string().min(1)).min(1),
        fastest: z.string().min(1),
        alternative: z.string().min(1),
        pitfall: z.string().min(1),
        transfer: z.string().min(1),
      }),
    )
    .min(1),
  patterns: z.array(
    z.object({
      id,
      title: z.string().min(1),
      feature: z.string().min(1),
      reaction: z.string().min(1),
      methods: z.array(z.string()),
      avoid: z.string(),
      steps: z.array(z.string()),
      topicIds: z.array(id),
    }),
  ),
  formulas: z.array(
    z.object({
      id,
      topicId: id,
      name: z.string().min(1),
      latex: z.string().min(1),
      meaning: z.string(),
      conditions: z.string(),
      cue: z.string(),
      cannot: z.string(),
      mistake: z.string(),
      related: z.array(id),
    }),
  ),
  chapters: z.array(
    z.object({
      id,
      title: z.string().min(1),
      topics: z.array(z.string()),
      available: z.boolean(),
    }),
  ),
});
export function validateRelations(c: z.infer<typeof catalogSchema>) {
  const ids = new Set(c.topics.map((t) => t.id)),
    qids = new Set(c.questions.map((q) => q.id)),
    pids = new Set(c.patterns.map((p) => p.id));
  if (
    ids.size !== c.topics.length ||
    qids.size !== c.questions.length ||
    pids.size !== c.patterns.length
  )
    throw new Error("内容 ID 不得重复");
  const visiting = new Set<string>(),
    done = new Set<string>();
  function walk(id: string) {
    if (visiting.has(id)) throw new Error("知识依赖存在循环");
    if (done.has(id)) return;
    visiting.add(id);
    for (const p of c.topics.find((t) => t.id === id)!.prerequisites) {
      if (!ids.has(p)) throw new Error("依赖知识点不存在");
      walk(p);
    }
    visiting.delete(id);
    done.add(id);
  }
  for (const t of c.topics) {
    walk(t.id);
    for (const b of t.blocks)
      if (b.questionId && !qids.has(b.questionId))
        throw new Error("课程绑定题目不存在");
  }
  for (const q of c.questions)
    if (
      !ids.has(q.topicId) ||
      !pids.has(q.typeId) ||
      q.reactionAnswer >= q.reaction.length ||
      (q.numeric && !Number.isFinite(Number(q.answer)))
    )
      throw new Error("题目关联或答案无效");
  for (const f of c.formulas)
    if (!ids.has(f.topicId)) throw new Error("公式知识点不存在");
}
