import { loadCatalog } from "@/server/store";
import { fail, json } from "@/server/http";
export const runtime = "nodejs";
export async function GET() {
  try {
    const c = await loadCatalog();
    return json({
      ...c,
      questions: c.questions.map((q) => ({
        id: q.id,
        topicId: q.topicId,
        typeId: q.typeId,
        level: q.level,
        prompt: q.prompt,
        options: q.options,
        numeric: q.numeric,
        reaction: q.reaction,
      })),
    });
  } catch (e) {
    return fail(e);
  }
}
