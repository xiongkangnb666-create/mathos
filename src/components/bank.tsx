"use client";
import { useState } from "react";
import { Shuffle, ArrowRight } from "lucide-react";
import { mastery } from "@/lib/learning";
import { dailyTasks } from "@/lib/learning";
import { useLearning, Empty } from "./context";
import { MathText } from "./math";
import { Solver } from "./solver";
export function Bank({
  id,
  reaction = false,
}: {
  id?: string;
  reaction?: boolean;
}) {
  const { catalog: c, state: s, go } = useLearning(),
    [topic, setTopic] = useState(
      c.topics.some((x) => x.id === id) ? id! : "all",
    ),
    [type, setType] = useState("all"),
    [level, setLevel] = useState("all"),
    [filter, setFilter] = useState("all"),
    [status, setStatus] = useState("all"),
    [active, setActive] = useState(""),
    [query, setQuery] = useState("");
  const questions = c.questions.filter(
    (q) =>
      (id !== "daily" || dailyTasks(s, c).training.includes(q.id)) &&
      (topic === "all" || q.topicId === topic) &&
      (type === "all" || q.typeId === type) &&
      (level === "all" || q.level === +level) &&
      (!query ||
        `${q.prompt} ${c.topics.find((x) => x.id === q.topicId)?.title}`.includes(
          query,
        )) &&
      (filter === "all" ||
        (filter === "new" && !s.attempts.some((a) => a.questionId === q.id)) ||
        (filter === "done" && s.attempts.some((a) => a.questionId === q.id)) ||
        (filter === "mistakes" && !!s.mistakes[q.id]) ||
        (filter === "favorites" && s.favorites.includes(q.id))) &&
      (status === "all" ||
        (status === "weak" &&
          mastery(
            s,
            c.topics.find((t) => t.id === q.topicId)!,
          ) < 70) ||
        (status === "strong" &&
          mastery(
            s,
            c.topics.find((t) => t.id === q.topicId)!,
          ) >= 70)),
  );
  if (active) {
    const q = c.questions.find((x) => x.id === active)!;
    return (
      <>
        <button className="text-button" onClick={() => setActive("")}>
          返回题库
        </button>
        <Solver
          key={active}
          question={q}
          mode={reaction ? "reaction" : "practice"}
          onNext={() =>
            setActive(
              questions[
                (questions.findIndex((x) => x.id === active) + 1) %
                  questions.length
              ]?.id || "",
            )
          }
        />
      </>
    );
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">
            {reaction ? "先识别，再计算" : "少而精 · 代表性训练"}
          </p>
          <h1>{reaction ? "第一反应训练" : "题库"}</h1>
          <p className="muted">
            {reaction
              ? "先选最合适的方法，说明为什么，再继续完整求解。"
              : "42 道原创代表题，覆盖概念、方法、陷阱与综合训练。"}
          </p>
        </div>
        <button
          className="secondary"
          disabled={!questions.length}
          onClick={() =>
            setActive(
              questions[Math.floor(Math.random() * questions.length)].id,
            )
          }
        >
          <Shuffle size={17} />
          随机训练
        </button>
      </div>
      <div className="filters surface">
        <label>
          章节
          <select>
            <option>极限与连续</option>
          </select>
        </label>
        <label>
          知识点
          <select value={topic} onChange={(e) => setTopic(e.target.value)}>
            <option value="all">全部知识点</option>
            {c.topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          题型
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="all">全部题型</option>
            {c.patterns.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          难度
          <select
            aria-label="难度"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
          >
            <option value="all">Level 1–7</option>
            {[1, 2, 3, 4, 5, 6, 7].map((x) => (
              <option key={x} value={x}>
                Level {x}
              </option>
            ))}
          </select>
        </label>
        <label>
          作答记录
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            {[
              ["all", "全部"],
              ["new", "未做过"],
              ["done", "已做过"],
              ["mistakes", "错过"],
              ["favorites", "已收藏"],
            ].map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label>
          掌握程度
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">全部</option>
            <option value="weak">需要强化</option>
            <option value="strong">基本掌握</option>
          </select>
        </label>
        <label>
          搜索题目
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="题干关键词"
          />
        </label>
      </div>
      <div className="section-heading">
        <span className="muted">找到 {questions.length} 道题</span>
        <button className="text-button" onClick={() => go("exam")}>
          10 题模拟训练
        </button>
      </div>
      <div className="question-list">
        {questions.map((q) => (
          <button
            key={q.id}
            className="question-row surface"
            onClick={() => setActive(q.id)}
          >
            <div>
              <div className="tags">
                <span>{c.topics.find((t) => t.id === q.topicId)?.title}</span>
                <span>Level {q.level}</span>
                {s.mistakes[q.id] && (
                  <span className="warning-tag">
                    错题 · {s.mistakes[q.id].status}
                  </span>
                )}
              </div>
              <MathText text={q.prompt} />
            </div>
            <ArrowRight size={18} />
          </button>
        ))}
      </div>
      {!questions.length && (
        <Empty>当前筛选没有匹配题目，调整条件后再试。</Empty>
      )}
    </>
  );
}
