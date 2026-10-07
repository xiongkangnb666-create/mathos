import { context, loadCatalog, loadState } from "@/server/store";
import { fail, json } from "@/server/http";
export async function GET(request: Request) {
  try {
    const ctx = await context(),
      s = await loadState(ctx),
      c = await loadCatalog(ctx.client),
      q = c.questions.find(
        (q) => q.id === new URL(request.url).searchParams.get("id"),
      );
    if (!q) throw new Error("题目不存在");
    return json({ hints: q.hints.slice(0, s.drafts[q.id]?.hints ?? 0) });
  } catch (e) {
    return fail(e);
  }
}
