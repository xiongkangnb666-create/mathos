"use client";
import { mastery, masteryLabel, unlocked } from "@/lib/learning";
import { useLearning, Progress } from "./context";
import { Lock, ArrowDown, ArrowRight } from "lucide-react";
export function KnowledgeMap() {
  const { catalog: c, state: s, go, now } = useLearning();
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">先修关系 · 表现驱动解锁</p>
          <h1>知识地图</h1>
          <p className="muted">理解从哪里来，也知道下一步去哪里。</p>
        </div>
      </div>
      <div className="map-legend">
        <span>0–29 陌生</span>
        <span>30–49 初步理解</span>
        <span>50–69 需要强化</span>
        <span>70+ 基本掌握</span>
      </div>
      <div className="knowledge-grid">
        {c.topics.map((t) => {
          const score = mastery(s, t),
            a = s.attempts.filter((x) => x.topicId === t.id),
            correct = a.length
              ? Math.round((a.filter((x) => x.correct).length / a.length) * 100)
              : 0,
            mistakes = Object.values(s.mistakes).filter(
              (m) =>
                c.questions.find((q) => q.id === m.questionId)?.topicId ===
                t.id,
            ).length,
            last = s.lessons[t.id]?.updatedAt || a.at(-1)?.at,
            due = Object.values(s.reviews).some(
              (r) => r.topicId === t.id && +new Date(r.due) <= now,
            ),
            status = due
              ? "待复习"
              : score >= 70
                ? "已掌握"
                : a.length && score < 50
                  ? "薄弱"
                  : s.lessons[t.id]
                    ? "学习中"
                    : "未开始";
          return (
            <section className="surface knowledge-node" key={t.id}>
              <div className="dependency">
                <ArrowDown size={13} />
                {t.prerequisites.length
                  ? t.prerequisites
                      .map((p) => c.topics.find((x) => x.id === p)?.title)
                      .join(" + ")
                  : "起点 · 无前置要求"}
              </div>
              <div className="section-heading">
                <h3>{t.title}</h3>
                {!unlocked(s, t, c) && <Lock size={15} />}
              </div>
              <span className={`tag ${score >= 70 ? "success-tag" : ""}`}>
                {status}
              </span>
              <div className="score-line">
                <b>
                  {score}
                  <small>%</small>
                </b>
                <span>{masteryLabel(score)}</span>
              </div>
              <Progress value={score} />
              <div className="node-meta">
                <span>正确率 {correct}%</span>
                <span>错题 {mistakes}</span>
                <span>
                  最近学习{" "}
                  {last
                    ? new Date(last).toLocaleDateString("zh-CN")
                    : "尚未开始"}
                </span>
              </div>
              <div className="node-actions">
                <button onClick={() => go("learn", t.id)}>课程</button>
                <button onClick={() => go("bank", t.id)}>练习</button>
                <button onClick={() => go("formulas", t.id)}>公式</button>
                <button onClick={() => go("mistakes", t.id)}>错题</button>
                <button onClick={() => go("reaction", t.id)}>题型</button>
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
export function PatternMap({ id }: { id?: string }) {
  const { catalog: c, go } = useLearning();
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">看到特征 · 选择方法</p>
          <h1>题型地图</h1>
          <p className="muted">认出一道题想考什么，再决定怎样算。</p>
        </div>
      </div>
      {id && (
        <button className="text-button" onClick={() => go("patterns")}>
          查看全部题型
        </button>
      )}
      <div className="pattern-grid">
        {c.patterns
          .filter((p) => !id || p.id === id)
          .map((p) => (
            <section className="surface" key={p.id}>
              <span className="eyebrow">{p.feature}</span>
              <h2>{p.title}</h2>
              <div className="pattern-reaction">
                <ArrowRight size={18} />
                {p.reaction}
              </div>
              <h3>方法优先级</h3>
              <p>{p.methods.join(" → ")}</p>
              <h3>标准步骤</h3>
              <ol>
                {p.steps.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ol>
              <div className="notice">常见坑：{p.avoid}</div>
              <div className="tags">
                {p.topicIds.map((id) => (
                  <button
                    className="tag"
                    key={id}
                    onClick={() => go("learn", id)}
                  >
                    {c.topics.find((t) => t.id === id)?.title}
                  </button>
                ))}
              </div>
              <button
                className="primary"
                onClick={() => go("reaction", p.topicIds[0])}
              >
                第一反应训练
              </button>
              <div className="node-actions">
                {c.questions
                  .filter((q) => p.topicIds.includes(q.topicId))
                  .slice(0, 3)
                  .map((q, i) => (
                    <button key={q.id} onClick={() => go("question", q.id)}>
                      {["代表题", "变式题", "进阶题"][i]}
                    </button>
                  ))}
              </div>
            </section>
          ))}
      </div>
    </>
  );
}
