"use client";
import { useState } from "react";
import { useLearning, Empty } from "./context";
import { MathText } from "./math";
import { Solver } from "./solver";
import { errorTypes } from "@/lib/types";
export function Reviews({
  mistakes = false,
  id,
}: {
  mistakes?: boolean;
  id?: string;
}) {
  const { catalog: c, state: s, now } = useLearning(),
    [active, setActive] = useState(""),
    [filter, setFilter] = useState("all"),
    [cause, setCause] = useState("all"),
    [showUpcoming, setShowUpcoming] = useState(false);
  const items = mistakes
    ? Object.values(s.mistakes)
        .filter(
          (m) =>
            (filter === "all" || m.status === filter) &&
            (cause === "all" || m.errorType === cause) &&
            (!id ||
              c.questions.find((q) => q.id === m.questionId)?.topicId === id),
        )
        .map((m) => ({
          q: c.questions.find((q) => q.id === m.questionId)!,
          m,
          r: s.reviews[m.questionId],
        }))
    : Object.values(s.reviews)
        .filter((r) => showUpcoming || +new Date(r.due) <= now)
        .sort((a, b) => a.due.localeCompare(b.due))
        .map((r) => ({
          q: c.questions.find((q) => q.id === r.questionId)!,
          r,
          m: s.mistakes[r.questionId],
        }));
  const q = c.questions.find((q) => q.id === active);
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">
            {mistakes ? "诊断原因 · 重新训练" : "主动回忆 · 间隔复习"}
          </p>
          <h1>{mistakes ? "错题医院" : "每日复习"}</h1>
          <p className="muted">
            {mistakes
              ? "连续三次独立答对后，错题标记为已掌握。"
              : "独立答对延长到 1、3、7、14、30、60 天；答错后 10 分钟再次练习。"}
          </p>
        </div>
      </div>
      {q ? (
        <>
          <button className="text-button" onClick={() => setActive("")}>
            返回列表
          </button>
          <Solver
            key={q.id}
            question={q}
            mode="review"
            onNext={() =>
              setActive(
                items[
                  (items.findIndex((x) => x.q.id === active) + 1) % items.length
                ]?.q.id || "",
              )
            }
          />
        </>
      ) : (
        <>
          <div className="filters">
            {mistakes ? (
              <>
                <label>
                  错题状态
                  <select
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  >
                    <option value="all">全部</option>
                    {["未解决", "正在巩固", "已掌握"].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
                <label>
                  错误原因
                  <select
                    value={cause}
                    onChange={(e) => setCause(e.target.value)}
                  >
                    <option value="all">全部原因</option>
                    {errorTypes.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
              </>
            ) : (
              <label className="check-label">
                <input
                  type="checkbox"
                  checked={showUpcoming}
                  onChange={(e) => setShowUpcoming(e.target.checked)}
                />
                显示尚未到期的复习
              </label>
            )}
          </div>
          {items.length ? (
            items.map(({ q, m, r }) => (
              <section key={q.id} className="surface review-row">
                <div className="tags">
                  <span>{c.topics.find((t) => t.id === q.topicId)?.title}</span>
                  {m && (
                    <span className="warning-tag">
                      {m.status} · 错 {m.errors} 次
                    </span>
                  )}
                  <span>复习阶段 {(r?.stage ?? 0) + 1}</span>
                </div>
                <MathText text={q.prompt} />
                {m && (
                  <p className="muted">
                    上次答案：{m.lastAnswer} · {m.errorType} · 连续独立正确{" "}
                    {m.streak}/3
                  </p>
                )}
                <div className="section-heading">
                  <span className="muted">
                    下次复习{" "}
                    {r
                      ? new Date(r.due).toLocaleString("zh-CN", {
                          timeZone: "Asia/Shanghai",
                        })
                      : "待安排"}
                  </span>
                  <div className="button-group">
                    <button
                      className="secondary"
                      onClick={() =>
                        setActive(
                          c.questions.find(
                            (x) => x.topicId === q.topicId && x.id !== q.id,
                          )?.id || q.id,
                        )
                      }
                    >
                      同型变式
                    </button>
                    <button className="primary" onClick={() => setActive(q.id)}>
                      独立重做
                    </button>
                  </div>
                </div>
              </section>
            ))
          ) : (
            <Empty>
              {mistakes
                ? "当前没有匹配的错题。答错时会自动保存。"
                : "今天没有到期题目。完成课程练习后，系统会自动安排下一次复习。"}
            </Empty>
          )}
        </>
      )}
    </>
  );
}
