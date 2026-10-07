"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Home,
  BookOpen,
  Network,
  Route,
  Zap,
  Library,
  RotateCcw,
  Stethoscope,
  Sigma,
  ChartNoAxesCombined,
  CalendarDays,
  Settings,
  LogOut,
  Search,
  Menu,
  X,
  Sun,
  Shield,
} from "lucide-react";
import type { Action, Catalog, StudyState, User } from "@/lib/types";
import { Context, api, type ActionResult } from "./context";
import { Auth } from "./auth";
import { Dashboard } from "./dashboard";
import { Courses } from "./course";
import { KnowledgeMap, PatternMap } from "./maps";
import { Bank } from "./bank";
import { Solver } from "./solver";
import { Reviews } from "./reviews";
import { Formulas } from "./formulas";
import { Analytics } from "./analytics";
import { Plans } from "./plans";
import { Exam } from "./exam";
import { Admin } from "./admin";
const navigation = [
  ["home", "学习首页", Home],
  ["learn", "系统学习", BookOpen],
  ["map", "知识地图", Network],
  ["patterns", "题型地图", Route],
  ["reaction", "第一反应", Zap],
  ["bank", "题库", Library],
  ["review", "每日复习", RotateCcw],
  ["mistakes", "错题医院", Stethoscope],
  ["formulas", "公式中心", Sigma],
  ["analytics", "学习数据", ChartNoAxesCombined],
  ["plans", "学习计划", CalendarDays],
] as const;
export function Workspace() {
  const [user, setUser] = useState<User | null>(null),
    [state, setState] = useState<StudyState | null>(null),
    [catalog, setCatalog] = useState<Catalog | null>(null),
    [mode, setMode] = useState("local"),
    [loading, setLoading] = useState(true),
    [view, setView] = useState("home"),
    [id, setId] = useState<string>(),
    [toast, setToast] = useState(""),
    [search, setSearch] = useState(""),
    [mobile, setMobile] = useState(false),
    [compact, setCompact] = useState(false),
    [name, setName] = useState(""),
    [theme, setTheme] = useState<StudyState["settings"]["theme"]>("system"),
    [recovery, setRecovery] = useState(false),
    [newPassword, setNewPassword] = useState(""),
    [now, setNow] = useState(() => Date.now());
  const lastActivity = useRef(0);
  const closeMenu = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const media = window.matchMedia("(max-width:900px)"),
      update = () => setCompact(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (!mobile) return;
    closeMenu.current?.focus();
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobile(false);
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [mobile]);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const notify = useCallback((s: string) => setToast(s), []);
  const go = useCallback((v: string, i?: string) => {
    setView(v);
    setId(i);
    setSearch("");
    setMobile(false);
    window.location.hash = `${v}${i ? "/" + i : ""}`;
    window.scrollTo({ top: 0 });
  }, []);
  const refresh = useCallback(async () => {
    const a = await api<{ user: User | null; mode: string }>("/api/auth");
    setMode(a.mode);
    setUser(a.user);
    if (a.user) {
      const [r, c] = await Promise.all([
        api<{ state: StudyState }>("/api/state"),
        api<Catalog>("/api/content"),
      ]);
      setState(r.state);
      setCatalog(c);
      setName(r.state.settings.name);
      setTheme(r.state.settings.theme);
    }
  }, []);
  useEffect(() => {
    async function init() {
      try {
        const hash = window.location.hash;
        if (hash.includes("access_token=")) {
          const p = new URLSearchParams(hash.slice(1));
          await api("/api/recovery", {
            access: p.get("access_token"),
            refresh: p.get("refresh_token"),
          });
          setRecovery(p.get("type") === "recovery");
          history.replaceState(null, "", "/");
        } else if (hash) {
          const [v, i] = hash.slice(1).split("/");
          setView(v);
          setId(i);
        }
        await refresh();
      } catch (e) {
        notify((e as Error).message);
      } finally {
        setLoading(false);
      }
    }
    void init();
    const navigate = () => {
      const [v, i] = window.location.hash.slice(1).split("/");
      if (v && !v.includes("=")) {
        setView(v);
        setId(i);
      }
    };
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, [refresh, notify]);
  const act = useCallback(async (a: Action) => {
    const r = await api<ActionResult>("/api/action", a);
    setState((prev) =>
      !prev || r.state.version >= prev.version ? r.state : prev,
    );
    return r;
  }, []);
  const currentTheme = state?.settings.theme;
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)"),
      apply = () => {
        document.documentElement.dataset.theme =
          currentTheme === "system" || !currentTheme
            ? media.matches
              ? "dark"
              : "light"
            : currentTheme;
      };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [currentTheme]);
  useEffect(() => {
    if (!user) return;
    const active = () => {
      lastActivity.current = Date.now();
    };
    window.addEventListener("pointerdown", active);
    window.addEventListener("keydown", active);
    lastActivity.current = Date.now();
    const timer = setInterval(() => {
      if (
        !document.hidden &&
        Date.now() - lastActivity.current < 60000 &&
        ["learn", "question", "bank", "reaction", "review", "exam"].includes(
          view,
        )
      )
        void act({
          kind: "time",
          seconds: 30,
          eventId: crypto.randomUUID(),
        }).catch(() => {});
    }, 30000);
    const focus = () => {
      if (!document.hidden)
        void api<{ state: StudyState }>("/api/state")
          .then((r) =>
            setState((prev) =>
              !prev || r.state.version >= prev.version ? r.state : prev,
            ),
          )
          .catch(() => {});
    };
    document.addEventListener("visibilitychange", focus);
    return () => {
      clearInterval(timer);
      window.removeEventListener("pointerdown", active);
      window.removeEventListener("keydown", active);
      document.removeEventListener("visibilitychange", focus);
    };
  }, [user, view, act]);
  async function logout() {
    try {
      await api("/api/auth", { op: "logout" });
      setUser(null);
      setState(null);
      go("home");
    } catch (e) {
      notify((e as Error).message);
    }
  }
  if (loading)
    return (
      <main className="loading">
        <span className="brand-mark">M</span>
        <p>正在读取你的学习工作台…</p>
      </main>
    );
  if (!user) return <Auth mode={mode} onLogin={refresh} />;
  if (!catalog || !state)
    return (
      <main className="loading">
        <p>学习数据加载失败。</p>
        {toast && <p role="alert">{toast}</p>}
        <button
          className="primary"
          onClick={() => refresh().catch((e) => notify(e.message))}
        >
          重新读取
        </button>
        <button className="secondary" onClick={logout}>
          退出登录
        </button>
      </main>
    );
  const q = catalog.questions.find((q) => q.id === id),
    searchResults = search.trim()
      ? [
          ...catalog.topics
            .filter((t) => `${t.title}${t.cue}`.includes(search))
            .map((t) => ({
              label: t.title,
              kind: "课程",
              view: "learn",
              id: t.id,
            })),
          ...catalog.formulas
            .filter((f) => `${f.name}${f.latex}`.includes(search))
            .map((f) => ({
              label: f.name,
              kind: "公式",
              view: "formulas",
              id: f.topicId,
            })),
          ...catalog.patterns
            .filter((p) =>
              `${p.title}${p.feature}${p.reaction}`.includes(search),
            )
            .map((p) => ({
              label: p.title,
              kind: "题型",
              view: "patterns",
              id: p.id,
            })),
          ...catalog.questions
            .filter((q) =>
              `${q.prompt}${catalog.topics.find((t) => t.id === q.topicId)?.title}`.includes(
                search,
              ),
            )
            .slice(0, 5)
            .map((q) => ({
              label: q.prompt.replace(/\$/g, ""),
              kind: "题目",
              view: "question",
              id: q.id,
            })),
        ].slice(0, 12)
      : [];
  return (
    <Context.Provider value={{ catalog, state, user, now, act, go, notify }}>
      <div className="app-shell">
        <a className="skip-link" href="#main-content">
          跳到内容
        </a>
        {mobile && (
          <button
            className="nav-backdrop"
            aria-label="关闭导航"
            onClick={() => setMobile(false)}
          />
        )}
        <aside
          className={`sidebar ${mobile ? "open" : ""}`}
          inert={compact && !mobile}
          aria-hidden={compact && !mobile}
        >
          {compact && (
            <button
              ref={closeMenu}
              className="icon-button mobile-close"
              aria-label="关闭导航"
              onClick={() => setMobile(false)}
            >
              <X size={20} />
            </button>
          )}
          <button className="brand" onClick={() => go("home")}>
            <span className="brand-mark">M</span>MathOS
          </button>
          <div className="sidebar-course">
            <span>考研数学一</span>
            <strong>高等数学</strong>
            <small>理解 · 识别 · 掌握</small>
          </div>
          <nav aria-label="主导航">
            {navigation.map(([v, label, Icon]) => (
              <button
                key={v}
                className={view === v ? "active" : ""}
                onClick={() => go(v)}
              >
                <Icon size={18} />
                {label}
                {v === "review" &&
                  Object.values(state.reviews).some(
                    (r) => +new Date(r.due) <= now,
                  ) && (
                    <b className="nav-count">
                      {
                        Object.values(state.reviews).filter(
                          (r) => +new Date(r.due) <= now,
                        ).length
                      }
                    </b>
                  )}
              </button>
            ))}
          </nav>
          <div className="sidebar-bottom">
            {user.admin && (
              <button onClick={() => go("admin")}>
                <Shield size={17} />
                内容管理
              </button>
            )}
            <button onClick={() => go("settings")}>
              <Settings size={17} />
              个人设置
            </button>
            <button onClick={logout}>
              <LogOut size={17} />
              退出登录
            </button>
            <span className="sidebar-version">MathOS 1.0 · 极限篇</span>
          </div>
        </aside>
        <div className="workspace" inert={compact && mobile}>
          <header className="topbar">
            <button
              className="icon-button mobile-menu"
              aria-label="打开导航"
              onClick={() => setMobile(true)}
            >
              <Menu size={20} />
            </button>
            <div className="global-search">
              <Search size={17} />
              <input
                aria-label="全局搜索"
                placeholder="搜索知识点、公式、题型、题目…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  className="icon-button"
                  aria-label="清除搜索"
                  onClick={() => setSearch("")}
                >
                  <X size={16} />
                </button>
              )}
              {search && (
                <div className="search-results">
                  {searchResults.length ? (
                    searchResults.map((r, i) => (
                      <button key={i} onClick={() => go(r.view, r.id)}>
                        <span className="tag">{r.kind}</span>
                        <span>{r.label}</span>
                      </button>
                    ))
                  ) : (
                    <p>没有找到匹配内容</p>
                  )}
                </div>
              )}
            </div>
            <div className="topbar-user">
              <span className="storage-pill">
                {mode === "local" ? "本机持久模式" : "云端同步"}
              </span>
              <button
                className="avatar"
                aria-label="个人设置"
                onClick={() => go("settings")}
              >
                {state.settings.name.slice(0, 1)}
              </button>
            </div>
          </header>
          <main id="main-content" className="main-content">
            {toast && (
              <div className="toast" role="status">
                {toast}
                <button
                  className="icon-button"
                  aria-label="关闭提示"
                  onClick={() => setToast("")}
                >
                  <X size={16} />
                </button>
              </div>
            )}
            {recovery && (
              <section className="surface">
                <h2>设置新密码</h2>
                <label>
                  新密码
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    minLength={12}
                  />
                </label>
                <button
                  className="primary"
                  onClick={() =>
                    api("/api/auth", { op: "password", password: newPassword })
                      .then(() => {
                        setRecovery(false);
                        notify("密码已更新");
                      })
                      .catch((e) => notify(e.message))
                  }
                >
                  更新密码
                </button>
              </section>
            )}
            {view === "home" ? (
              <Dashboard />
            ) : view === "learn" ? (
              <Courses key={id || "list"} id={id} />
            ) : view === "map" ? (
              <KnowledgeMap />
            ) : view === "patterns" ? (
              <PatternMap id={id} />
            ) : view === "bank" || view === "reaction" ? (
              <Bank
                key={`${view}-${id}`}
                id={id}
                reaction={view === "reaction"}
              />
            ) : view === "review" || view === "mistakes" ? (
              <Reviews
                key={`${view}-${id}`}
                mistakes={view === "mistakes"}
                id={id}
              />
            ) : view === "formulas" ? (
              <Formulas key={id} id={id} />
            ) : view === "analytics" ? (
              <Analytics />
            ) : view === "plans" ? (
              <Plans />
            ) : view === "exam" ? (
              <Exam />
            ) : view === "question" && q ? (
              <>
                <button
                  className="text-button"
                  onClick={() => go("learn", q.topicId)}
                >
                  返回关联课程
                </button>
                <Solver key={q.id} question={q} />
              </>
            ) : view === "admin" ? (
              <Admin />
            ) : view === "settings" ? (
              <section className="surface settings-panel">
                <p className="eyebrow">个人资料与偏好</p>
                <h1>个人设置</h1>
                <label>
                  昵称
                  <input
                    value={name}
                    maxLength={40}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
                <label>
                  邮箱
                  <input value={user.email} readOnly />
                </label>
                <label>
                  主题
                  <Sun size={15} />
                  <select
                    value={theme}
                    onChange={(e) => setTheme(e.target.value as typeof theme)}
                  >
                    <option value="light">浅色</option>
                    <option value="dark">深色</option>
                    <option value="system">跟随系统</option>
                  </select>
                </label>
                <button
                  className="primary"
                  onClick={() =>
                    act({ kind: "settings", name, theme })
                      .then(() => notify("设置已保存"))
                      .catch((e) => notify(e.message))
                  }
                >
                  保存设置
                </button>
                <p className="muted">
                  {mode === "local"
                    ? "学习数据存储在本机 SQLite 数据库，刷新和重新登录后保留。接入 Supabase 可启用云端同步。"
                    : "学习数据绑定当前账号，换设备登录即可继续。"}
                </p>
              </section>
            ) : (
              <Dashboard />
            )}
          </main>
        </div>
      </div>
    </Context.Provider>
  );
}
