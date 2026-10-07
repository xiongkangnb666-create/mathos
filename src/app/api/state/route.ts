import { context, loadState } from "@/server/store";
import { fail, json } from "@/server/http";
export const runtime = "nodejs";
export async function GET() {
  try {
    const ctx = await context();
    return json({ user: ctx.user, state: await loadState(ctx) });
  } catch (e) {
    return fail(e);
  }
}
