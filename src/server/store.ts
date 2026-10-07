import { cookies } from "next/headers";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { catalog } from "../../content/curriculum";
import { emptyState, mastery, dailyTasks } from "../lib/learning";
import type { Catalog, StudyState, User } from "../lib/types";
import {
  localUser,
  localLoad,
  localSave,
  localCatalog,
  localSaveCatalog,
} from "./local";
export const storageMode = () =>
  process.env.MATHOS_STORAGE === "supabase" ? "supabase" : "local";
export function assertConfig() {
  if (process.env.VERCEL && storageMode() !== "supabase")
    throw new Error("线上部署必须配置 Supabase，禁止使用临时本地数据库");
  if (
    storageMode() === "supabase" &&
    (!process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  )
    throw new Error("Supabase 尚未配置");
}
export function supabase(token?: string): SupabaseClient {
  assertConfig();
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      ...(token
        ? { global: { headers: { Authorization: `Bearer ${token}` } } }
        : {}),
    },
  );
}
export async function setTokens(access: string, refresh?: string) {
  const jar = await cookies();
  const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 30 * 86400,
  };
  jar.set("mathos-session", access, options);
  if (refresh) jar.set("mathos-refresh", refresh, options);
}
export async function clearTokens() {
  const jar = await cookies();
  jar.delete("mathos-session");
  jar.delete("mathos-refresh");
}
export async function context(): Promise<{
  user: User;
  client?: SupabaseClient;
}> {
  assertConfig();
  const jar = await cookies(),
    token = jar.get("mathos-session")?.value;
  if (!token) throw new Error("UNAUTHORIZED");
  if (storageMode() === "local") {
    const user = localUser(token);
    if (!user) throw new Error("UNAUTHORIZED");
    return { user };
  }
  let current = token,
    client = supabase(current),
    result = await client.auth.getUser(current);
  if (result.error) {
    const refresh = jar.get("mathos-refresh")?.value;
    if (!refresh) throw new Error("UNAUTHORIZED");
    const renewed = await supabase().auth.refreshSession({
      refresh_token: refresh,
    });
    if (renewed.error || !renewed.data.session) throw new Error("UNAUTHORIZED");
    current = renewed.data.session.access_token;
    await setTokens(current, renewed.data.session.refresh_token);
    client = supabase(current);
    result = await client.auth.getUser(current);
  }
  const u = result.data.user;
  if (!u) throw new Error("UNAUTHORIZED");
  const { data: p, error } = await client
    .from("profiles")
    .select("display_name,is_admin")
    .eq("id", u.id)
    .single();
  if (error) throw new Error("账号资料读取失败，请检查数据库迁移");
  return {
    user: {
      id: u.id,
      email: u.email!,
      name: p.display_name,
      admin: p.is_admin,
    },
    client,
  };
}
export async function loadState(
  ctx: Awaited<ReturnType<typeof context>>,
): Promise<StudyState> {
  if (!ctx.client) {
    const s = localLoad(ctx.user.id) ?? emptyState(ctx.user.name);
    const c = localCatalog() ?? catalog;
    for (const a of s.attempts)
      a.level ??= c.questions.find((q) => q.id === a.questionId)?.level;
    return s;
  }
  const { data, error } = await ctx.client
    .from("learning_state")
    .select("payload")
    .eq("user_id", ctx.user.id)
    .maybeSingle();
  if (error) throw new Error("学习数据读取失败");
  return data?.payload ?? emptyState(ctx.user.name);
}
export async function saveState(
  ctx: Awaited<ReturnType<typeof context>>,
  s: StudyState,
  expected: number,
) {
  if (!ctx.client) return localSave(ctx.user.id, s, expected);
  const c = await loadCatalog(ctx.client);
  const d = dailyTasks(s, c);
  const { error } = await ctx.client.rpc("save_learning_state", {
    p_payload: s,
    p_expected: expected,
    p_scores: Object.fromEntries(c.topics.map((t) => [t.id, mastery(s, t)])),
    p_daily: {
      training: d.training,
      pace: d.pace,
      due: d.due.map((x) => x.questionId),
      weak: d.weak.map((x) => x.id),
      learn: d.learn?.id,
      next: d.next,
    },
  });
  if (error)
    throw new Error(
      error.message.includes("CONFLICT") ? "CONFLICT" : "学习数据保存失败",
    );
}
export async function loadCatalog(client?: SupabaseClient): Promise<Catalog> {
  if (storageMode() === "local") {
    const c = localCatalog() ?? catalog;
    return { ...c, topics: [...c.topics].sort((a, b) => a.order - b.order) };
  }
  if (!client) client = supabase();
  const { data, error } = await client
    .from("content_catalog")
    .select("payload")
    .eq("id", 1)
    .single();
  if (error) throw new Error("课程内容读取失败，请先执行 migration 与 seed");
  const c = data.payload as Catalog;
  return { ...c, topics: [...c.topics].sort((a, b) => a.order - b.order) };
}
export async function saveCatalog(
  c: Catalog,
  ctx: Awaited<ReturnType<typeof context>>,
) {
  if (!ctx.user.admin) throw new Error("FORBIDDEN");
  if (!ctx.client) return localSaveCatalog(c);
  const { error } = await ctx.client.rpc("save_content_catalog", {
    p_payload: c,
  });
  if (error) throw new Error("课程发布失败，请检查管理员权限");
}
