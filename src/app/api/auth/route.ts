import { cookies } from "next/headers";
import { authSchema } from "@/server/validation";
import {
  assertConfig,
  clearTokens,
  context,
  setTokens,
  storageMode,
  supabase,
} from "@/server/store";
import { localAuth, localLogout, localRate } from "@/server/local";
import { checkOrigin, fail, json } from "@/server/http";
export const runtime = "nodejs";
export async function GET() {
  try {
    const ctx = await context();
    return json({ user: ctx.user, mode: storageMode() });
  } catch {
    return json({ user: null, mode: storageMode() });
  }
}
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    assertConfig();
    const a = authSchema.parse(await request.json());
    const jar = await cookies();
    if (a.op === "logout") {
      const token = jar.get("mathos-session")?.value;
      if (token) {
        if (storageMode() === "local") localLogout(token);
        else {
          const refresh = jar.get("mathos-refresh")?.value;
          const client = supabase();
          if (refresh) {
            await client.auth.setSession({
              access_token: token,
              refresh_token: refresh,
            });
            await client.auth.signOut({ scope: "local" });
          }
        }
      }
      await clearTokens();
      return json({ ok: true });
    }
    if (a.op === "password") {
      const ctx = await context();
      if (!ctx.client)
        throw new Error(
          "本地账号暂不支持自助修改密码，请使用 SQLite 备份与管理员恢复流程",
        );
      if (!a.password) throw new Error("请输入新密码");
      const client = supabase();
      const restored = await client.auth.setSession({
        access_token: jar.get("mathos-session")!.value,
        refresh_token: jar.get("mathos-refresh")!.value,
      });
      if (restored.error) throw new Error("恢复链接已失效");
      const { error, data } = await client.auth.updateUser({
        password: a.password,
      });
      if (error || !data.user)
        throw new Error("密码修改失败，请重新申请恢复链接");
      const { data: session } = await client.auth.getSession();
      if (session.session)
        await setTokens(
          session.session.access_token,
          session.session.refresh_token,
        );
      return json({ ok: true });
    }
    if (!a.email) throw new Error("请输入邮箱");
    const email = a.email.toLowerCase();
    if (a.op === "reset") {
      if (storageMode() === "local")
        return json({
          message:
            "本地模式没有邮件服务。请联系本机管理员恢复；接入 Supabase 后此处可发送密码恢复邮件。",
        });
      const { error } = await supabase().auth.resetPasswordForEmail(email, {
        redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/?recovery=1`,
      });
      if (error) throw new Error("邮件发送失败，请稍后重试");
      return json({ message: "如果该邮箱存在，将收到密码恢复邮件。" });
    }
    if (!a.password) throw new Error("请输入密码");
    if (storageMode() === "local") {
      localRate(`auth:${email}`);
      const { token, user } = localAuth(
        email,
        a.password,
        a.op === "signup" ? a.name || "同学" : undefined,
      );
      await setTokens(token);
      return json({ user });
    }
    const client = supabase();
    const result =
      a.op === "signup"
        ? await client.auth.signUp({
            email,
            password: a.password,
            options: { data: { display_name: a.name || "同学" } },
          })
        : await client.auth.signInWithPassword({ email, password: a.password });
    if (result.error)
      throw new Error(
        a.op === "login"
          ? "邮箱、密码不正确或邮箱尚未验证"
          : "注册失败，请检查密码或稍后重试",
      );
    if (!result.data.session)
      return json({ message: "请查收确认邮件，验证邮箱后再登录。" });
    await setTokens(
      result.data.session.access_token,
      result.data.session.refresh_token,
    );
    return json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
