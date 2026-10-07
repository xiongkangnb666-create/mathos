"use client";
import { useState } from "react";
import { Star } from "lucide-react";
import { mastery } from "@/lib/learning";
import { useLearning, Empty } from "./context";
import { MathText } from "./math";
export function Formulas({ id }: { id?: string }) {
  const { catalog: c, state: s, act, go, notify } = useLearning(),
    [query, setQuery] = useState(""),
    [topic, setTopic] = useState(id || "all"),
    [filter, setFilter] = useState("all");
  const list = c.formulas.filter(
    (f) =>
      (topic === "all" || f.topicId === topic) &&
      (filter === "all" ||
        (filter === "favorites" && s.favorites.includes(f.id)) ||
        (filter === "weak" &&
          mastery(
            s,
            c.topics.find((t) => t.id === f.topicId)!,
          ) < 70)) &&
      `${f.name}${f.latex}${f.cue}`.includes(query),
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">公式、条件与使用场景</p>
          <h1>公式中心</h1>
          <p className="muted">记住公式，也记住它为什么成立、何时能用。</p>
        </div>
      </div>
      <div className="filters surface">
        <label>
          搜索
          <input
            placeholder="搜索名称、公式或方法"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label>
          知识点
          <select value={topic} onChange={(e) => setTopic(e.target.value)}>
            <option value="all">全部</option>
            {c.topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          标签
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">全部 · 高频核心</option>
            <option value="favorites">已收藏</option>
            <option value="weak">薄弱关联</option>
          </select>
        </label>
      </div>
      <div className="formula-list">
        {list.map((f) => (
          <section className="surface" key={f.id}>
            <div className="section-heading">
              <h2>{f.name}</h2>
              <button
                className={`icon-button ${s.favorites.includes(f.id) ? "starred" : ""}`}
                aria-label={`收藏${f.name}`}
                onClick={() =>
                  act({ kind: "favorite", id: f.id }).catch((e) =>
                    notify(e.message),
                  )
                }
              >
                <Star size={18} />
              </button>
            </div>
            <MathText className="formula-display" text={f.latex} />
            <p>{f.meaning}</p>
            <div className="solution-grid">
              <div>
                <h3>使用条件</h3>
                <p>{f.conditions}</p>
                <h3>什么时候想到</h3>
                <p>{f.cue}</p>
              </div>
              <div>
                <h3>什么时候不能直接用</h3>
                <p>{f.cannot}</p>
                <h3>常见错误</h3>
                <p>{f.mistake}</p>
              </div>
            </div>
            <div className="node-actions">
              <button onClick={() => go("learn", f.topicId)}>
                查看课程推导
              </button>
              <button onClick={() => go("bank", f.topicId)}>典型例题</button>
              {f.related.map((id) => (
                <button
                  key={id}
                  onClick={() => {
                    setTopic(
                      c.formulas.find((x) => x.id === id)?.topicId || "all",
                    );
                    setQuery("");
                  }}
                >
                  关联：{c.formulas.find((x) => x.id === id)?.name}
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
      {!list.length && <Empty>没有匹配的公式，试试调整筛选条件。</Empty>}
    </>
  );
}
