"use client";
import { useEffect, useState } from "react";
import type { Catalog } from "@/lib/types";
import { api, useLearning } from "./context";
type Collection = "topics" | "questions" | "patterns" | "formulas" | "chapters";
const labels: Record<string, string> = {
  title: "标题",
  id: "唯一 ID",
  prompt: "题目",
  answer: "正确答案",
  topicId: "知识点 ID",
  chapterId: "章节 ID",
  typeId: "题型 ID",
  prerequisites: "依赖知识点（JSON 数组）",
  blocks: "教学 Block（JSON 数组）",
  hints: "三层提示（JSON 数组）",
  steps: "解析步骤（JSON 数组）",
  options: "答案选项（JSON 数组）",
  reaction: "第一反应选项（JSON 数组）",
  reactionAnswer: "正确方法索引",
  level: "难度 1–7",
  numeric: "数值判题",
  translation: "题目翻译",
  breakthrough: "突破口",
  fastest: "最快解法",
  alternative: "其他解法",
  pitfall: "常见错误",
  transfer: "举一反三",
  cue: "看到什么想到什么",
  minutes: "分钟",
  order: "顺序",
  name: "名称",
  latex: "公式（用 $ 包裹）",
  meaning: "含义与直觉",
  conditions: "使用条件",
  cannot: "不能直接使用的情形",
  mistake: "常见错误",
  related: "关联公式（JSON 数组）",
  feature: "题目特征",
  methods: "方法优先级（JSON 数组）",
  avoid: "常见坑",
  topicIds: "知识点 ID（JSON 数组）",
  topics: "知识点标题（JSON 数组）",
  available: "内容可用",
};
export function Admin() {
  const { notify, user } = useLearning(),
    [catalog, setCatalog] = useState<Catalog | null>(null),
    [collection, setCollection] = useState<Collection>("topics"),
    [selected, setSelected] = useState(""),
    [fields, setFields] = useState<Record<string, string>>({}),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    api<Catalog>("/api/admin")
      .then(setCatalog)
      .catch((e) => setError(e.message));
  }, []);
  if (!user.admin) return <p>没有管理员权限。</p>;
  function select(id: string) {
    setSelected(id);
    const entity = catalog?.[collection].find((x) => x.id === id);
    setFields(
      Object.fromEntries(
        Object.entries(entity || {}).map(([k, v]) => [
          k,
          typeof v === "string" ? v : JSON.stringify(v, null, 2),
        ]),
      ),
    );
  }
  async function save() {
    if (!catalog) return;
    setBusy(true);
    setError("");
    try {
      const template =
        catalog[collection].find((x) => x.id === selected) ||
        catalog[collection][0];
      const entity = Object.fromEntries(
        Object.entries(fields).map(([k, v]) => [
          k,
          typeof (template as unknown as Record<string, unknown>)[k] ===
          "string"
            ? v
            : JSON.parse(v),
        ]),
      );
      const list = selected
        ? catalog[collection].map((x) => (x.id === selected ? entity : x))
        : [...catalog[collection], entity];
      const next = { ...catalog, [collection]: list };
      await api("/api/admin", next);
      setCatalog(next);
      setSelected(entity.id);
      notify("内容已发布，刷新学习页面后生效。");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">仅管理员 · 服务端验证</p>
          <h1>内容管理</h1>
          <p className="muted">
            编辑章节、依赖、课程块、题目、提示、解析与公式。发布前自动检查关联和依赖循环。
          </p>
        </div>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {catalog && (
        <div className="surface">
          <div className="filters">
            <label>
              内容类型
              <select
                value={collection}
                onChange={(e) => {
                  setCollection(e.target.value as Collection);
                  setSelected("");
                  setFields({});
                }}
              >
                {[
                  ["topics", "知识点与课程"],
                  ["questions", "题目、提示与解析"],
                  ["patterns", "题型"],
                  ["formulas", "公式"],
                  ["chapters", "章节"],
                ].map(([v, l]) => (
                  <option value={v} key={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label>
              选择记录
              <select value={selected} onChange={(e) => select(e.target.value)}>
                <option value="">选择内容</option>
                {catalog[collection].map((x) => (
                  <option key={x.id} value={x.id}>
                    {"title" in x ? x.title : "name" in x ? x.name : x.id}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="secondary"
              onClick={() => {
                select(catalog[collection][0].id);
                setSelected("");
                setFields(
                  Object.fromEntries(
                    Object.entries(catalog[collection][0]).map(([k, v]) => [
                      k,
                      k === "id"
                        ? ""
                        : typeof v === "string"
                          ? v
                          : JSON.stringify(v, null, 2),
                    ]),
                  ),
                );
              }}
            >
              新增记录
            </button>
          </div>
          <div className="admin-fields">
            {Object.entries(fields).map(([key, value]) => (
              <label key={key}>
                {labels[key] || key}
                {value.length > 100 || value.startsWith("[") ? (
                  <textarea
                    rows={key === "blocks" ? 16 : 5}
                    value={value}
                    onChange={(e) =>
                      setFields((f) => ({ ...f, [key]: e.target.value }))
                    }
                  />
                ) : (
                  <input
                    value={value}
                    disabled={key === "id" && !!selected}
                    onChange={(e) =>
                      setFields((f) => ({ ...f, [key]: e.target.value }))
                    }
                  />
                )}
              </label>
            ))}
          </div>
          {Object.keys(fields).length > 0 && (
            <button className="primary" disabled={busy} onClick={save}>
              {busy ? "检查与保存…" : "校验并发布内容"}
            </button>
          )}
        </div>
      )}
    </>
  );
}
