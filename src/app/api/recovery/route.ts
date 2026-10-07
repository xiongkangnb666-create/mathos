import { z } from "zod";
import { setTokens, storageMode, supabase } from "@/server/store";
import { checkOrigin, fail, json } from "@/server/http";
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    if (storageMode() !== "supabase") throw new Error("FORBIDDEN");
    const a = z
      .object({
        access: z.string().min(20).max(5000),
        refresh: z.string().min(10).max(1000),
      })
      .parse(await request.json());
    const { data, error } = await supabase().auth.getUser(a.access);
    if (error || !data.user) throw new Error("恢复链接无效或已过期");
    await setTokens(a.access, a.refresh);
    return json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
