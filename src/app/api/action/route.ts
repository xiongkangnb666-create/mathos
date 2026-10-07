import { actionSchema } from "@/server/validation";
import { context, loadState, loadCatalog, saveState } from "@/server/store";
import { applyAction, mastery } from "@/lib/learning";
import { checkOrigin, fail, json } from "@/server/http";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const a = actionSchema.parse(await request.json()),
      ctx = await context(),
      c = await loadCatalog(ctx.client);
    let s = await loadState(ctx);
    for (let retry = 0; retry < 4; retry++) {
      const next = applyAction(s, a, c);
      try {
        await saveState(ctx, next, s.version);
        s = next;
        break;
      } catch (e) {
        if (!(e instanceof Error) || e.message !== "CONFLICT" || retry === 3)
          throw e;
        s = await loadState(ctx);
      }
    }
    const q =
      "questionId" in a
        ? c.questions.find((x) => x.id === a.questionId)
        : undefined;
    const last =
      a.kind === "answer"
        ? s.attempts.find((x) => x.id === a.eventId)
        : undefined;
    return json({
      state: s,
      ...(q
        ? {
            mastery: mastery(
              s,
              c.topics.find((t) => t.id === q.topicId)!,
            ),
          }
        : {}),
      ...(last
        ? {
            result: {
              correct: last.correct,
              reactionCorrect: last.reactionCorrect,
              reaction: q!.reaction[q!.reactionAnswer],
              ...(a.kind === "answer" && a.mode !== "reaction"
                ? { solution: q }
                : {
                    explanation: `${q!.translation} 方法优势：${q!.fastest} 常见坑：${q!.pitfall}`,
                  }),
            },
          }
        : {}),
      ...(a.kind === "hint" && q
        ? { hints: q.hints.slice(0, s.drafts[q.id].hints) }
        : {}),
      ...(a.kind === "reveal" && q ? { solution: q } : {}),
    });
  } catch (e) {
    return fail(e);
  }
}
