"use client";
import { useState } from "react";
import { ArrowRight, BookOpen, Check, Activity } from "lucide-react";
import { api } from "./context";
export function Auth({
  mode,
  onLogin,
}: {
  mode: string;
  onLogin: () => Promise<void>;
}) {
  const [op, setOp] = useState<"login" | "signup" | "reset">("login"),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [name, setName] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const r = await api<{ message?: string }>("/api/auth", {
        op,
        email,
        ...(op !== "reset" ? { password } : {}),
        ...(op === "signup" ? { name } : {}),
      });
      if (r.message) setMessage(r.message);
      else await onLogin();
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-layout">
      <section className="auth-story">
        <div className="brand">
          <span className="brand-mark">M</span> MathOS
        </div>
        <p className="eyebrow">考研数学一 · 高等数学</p>
        <h1>
          把数学，
          <br />
          真正学会。
        </h1>
        <p className="story-text">
          先理解为什么，再识别怎么做。
          <br />
          让每一次练习，都成为下一步的依据。
        </p>
        <div className="auth-flow">
          <BookOpen size={20} />
          <span>理解</span>
          <i />
          <span>训练</span>
          <i />
          <span>复习</span>
          <i />
          <Check size={20} />
          <span>掌握</span>
        </div>
        <div className="auth-example">
          <span className="eyebrow">看到什么 · 想到什么</span>
          <h3>低阶项抵消</h3>
          <p>eˣ − 1 − x</p>
          <small>先想到泰勒，寻找第一个非零项。</small>
        </div>
        <p className="auth-note">
          <Activity size={16} /> 从极限出发，建立可迁移的解题能力
        </p>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <p className="eyebrow">你的学习工作台</p>
          <h2>
            {op === "signup"
              ? "开始你的数学进阶"
              : op === "reset"
                ? "找回密码"
                : "欢迎回来"}
          </h2>
          <p className="muted">
            {op === "signup"
              ? "从理解第一个极限开始。"
              : "继续上次的进度，完成今天最值得做的任务。"}
          </p>
          {op !== "reset" && (
            <div className="segmented">
              <button
                onClick={() => {
                  setOp("login");
                  setMessage("");
                }}
                className={op === "login" ? "active" : ""}
              >
                登录
              </button>
              <button
                onClick={() => {
                  setOp("signup");
                  setMessage("");
                }}
                className={op === "signup" ? "active" : ""}
              >
                注册
              </button>
            </div>
          )}
          <form onSubmit={submit}>
            {op === "signup" && (
              <label>
                怎么称呼你
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  maxLength={40}
                  autoComplete="nickname"
                  placeholder="你的名字"
                />
              </label>
            )}
            <label>
              邮箱
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                placeholder="you@example.com"
              />
            </label>
            {op !== "reset" && (
              <label>
                密码
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={12}
                  maxLength={128}
                  autoComplete={
                    op === "signup" ? "new-password" : "current-password"
                  }
                  placeholder="至少 12 位"
                />
              </label>
            )}
            {message && (
              <p className="notice" role="status">
                {message}
              </p>
            )}
            <button className="primary full" disabled={busy}>
              {busy
                ? "正在处理…"
                : op === "signup"
                  ? "创建账号"
                  : op === "reset"
                    ? "发送恢复邮件"
                    : "进入学习工作台"}
              <ArrowRight size={17} />
            </button>
          </form>
          <button
            className="text-button"
            onClick={() => {
              setOp(op === "reset" ? "login" : "reset");
              setMessage("");
            }}
          >
            {op === "reset" ? "返回登录" : "忘记密码？"}
          </button>
          <div className="storage-note">
            {mode === "local"
              ? "当前为本机持久模式：账号与学习数据保存到本机数据库。跨设备同步需接入 Supabase。"
              : "账号与学习数据由 Supabase 保存，登录后可跨设备继续。"}
          </div>
        </div>
      </section>
    </main>
  );
}
