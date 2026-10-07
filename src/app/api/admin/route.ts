import { context, loadCatalog, saveCatalog } from "@/server/store";
import { catalogSchema, validateRelations } from "@/server/validation";
import { checkOrigin, fail, json } from "@/server/http";
export const runtime = "nodejs";
export async function GET() {
  try {
    const ctx = await context();
    if (!ctx.user.admin) throw new Error("FORBIDDEN");
    return json(await loadCatalog(ctx.client));
  } catch (e) {
    return fail(e);
  }
}
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const ctx = await context();
    if (!ctx.user.admin) throw new Error("FORBIDDEN");
    const c = catalogSchema.parse(await request.json());
    validateRelations(c);
    await saveCatalog(c, ctx);
    return json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
