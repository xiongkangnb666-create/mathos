"use client";
import { useState } from "react";
import { Lock, CheckCircle2, ChevronLeft, ChevronRight } from "lucide-react";
import { mastery, masteryLabel, unlocked } from "@/lib/learning";
import { useLearning, Progress } from "./context";
import { MathText } from "./math";
import { Visual } from "./visual";
export function Courses({ id }: { id?: string }) {
  const { catalog: c, state: s, go, act } = useLearning(),
    [viewBlock, setViewBlock] = useState<number | null>(null),
    [recall, setRecall] = useState(""),
    [recalled, setRecalled] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const t = c.topics.find((x) => x.id === id);
  if (!t)
    return (
      <>
        <div className="page-heading">
          <div>
            <p className="eyebrow">循序渐进</p>
            <h1>系统学习</h1>
            <p className="muted">用表现解锁下一知识点。先理解，再独立训练。</p>
          </div>
        </div>
        <div className="course-list">
          {c.topics.map((topic) => {
            const open = unlocked(s, topic, c),
              score = mastery(s, topic);
            return (
              <button
                key={topic.id}
                className="course-row surface"
                onClick={() => go("learn", topic.id)}
              >
                <span className="course-number">
                  {String(topic.order + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3>{topic.title}</h3>
                  <p>{topic.cue}</p>
                  <small>
                    {topic.blocks.length} 个教学块 · 3 道代表题 · 约{" "}
                    {topic.minutes} 分钟
                  </small>
                </div>
                <div className="course-status">
                  {open ? <CheckCircle2 size={18} /> : <Lock size={18} />}
                  <span>
                    {score}% · {masteryLabel(score)}
                  </span>
                  <Progress value={score} />
                </div>
              </button>
            );
          })}
        </div>
        <div className="surface">
          <h2>后续高数体系</h2>
          <p className="muted">
            以下是课程扩展结构。当前可学习内容集中在极限模块。
          </p>
          <div className="roadmap">
            {c.chapters
              .filter((x) => !x.available)
              .map((ch) => (
                <details key={ch.id}>
                  <summary>{ch.title}</summary>
                  <p>{ch.topics.join(" · ")}</p>
                </details>
              ))}
          </div>
        </div>
      </>
    );
  const open = unlocked(s, t, c),
    progress = s.lessons[t.id]?.block ?? 0,
    j = Math.min(viewBlock ?? progress, t.blocks.length - 1),
    b = t.blocks[j];
  async function next() {
    setError("");
    setBusy(true);
    try {
      if (j < progress) {
        setViewBlock(j + 1);
        return;
      }
      await act({
        kind: "lesson",
        topicId: t!.id,
        block: progress + 1,
        ...(b.kind === "recall" ? { recall: recalled } : {}),
      });
      setViewBlock(null);
      setRecall("");
      setRecalled(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button className="text-button" onClick={() => go("learn")}>
        <ChevronLeft size={16} />
        全部课程
      </button>
      <div className="page-heading">
        <div>
          <p className="eyebrow">
            极限模块 · {String(t.order + 1).padStart(2, "0")}
          </p>
          <h1>{t.title}</h1>
        </div>
        <span className="pill">掌握度 {mastery(s, t)}%</span>
      </div>
      {!open ? (
        <div className="surface locked">
          <Lock size={32} />
          <h2>先把前置知识练扎实</h2>
          <p>以下知识达到 70% 掌握度后，本课程自动解锁。</p>
          {t.prerequisites.map((p) => (
            <button className="secondary" key={p} onClick={() => go("bank", p)}>
              {c.topics.find((x) => x.id === p)?.title} ·{" "}
              {mastery(
                s,
                c.topics.find((x) => x.id === p)!,
              )}
              %
            </button>
          ))}
        </div>
      ) : (
        <div className="lesson-layout">
          <aside className="lesson-index">
            {t.blocks.map((x, i) => (
              <button
                key={x.id}
                className={i === j ? "active" : ""}
                disabled={i > progress}
                onClick={() => {
                  setViewBlock(i);
                  setRecall("");
                  setRecalled(false);
                }}
              >
                <span>{String(i + 1).padStart(2, "0")}</span>
                {x.title}
                {i < progress && <CheckCircle2 size={13} />}
              </button>
            ))}
          </aside>
          <article className="lesson-paper">
            <div className="section-heading">
              <span className="eyebrow">
                BLOCK {j + 1} / {t.blocks.length}
              </span>
              <span className="muted">
                {Math.round((progress / t.blocks.length) * 100)}% 已完成
              </span>
            </div>
            <Progress value={Math.round((progress / t.blocks.length) * 100)} />
            <h2>{b.title}</h2>
            <MathText text={b.body} />
            {b.visual && <Visual kind={b.visual} />}
            <div className="lesson-extra">
              {b.kind === "question" && (
                <>
                  <button
                    className="primary"
                    onClick={() => go("question", b.questionId)}
                  >
                    进入练习
                  </button>
                  <p className="muted">完成后返回本课，进度会自动保留。</p>
                </>
              )}
              {b.kind === "recall" && (
                <>
                  <label>
                    合上笔记，先用自己的话回答
                    <textarea
                      value={recall}
                      onChange={(e) => setRecall(e.target.value)}
                      rows={4}
                    />
                  </label>
                  {recall.trim().length > 3 && (
                    <button
                      className="secondary"
                      onClick={() => setRecalled(true)}
                    >
                      已独立回忆，核对要点
                    </button>
                  )}
                  {recalled && (
                    <div className="notice">
                      <MathText
                        text={
                          t.blocks[6].body +
                          "\n" +
                          t.blocks[9].body +
                          "\n" +
                          t.blocks[12].body
                        }
                      />
                      <label className="check-label">
                        <input
                          type="checkbox"
                          checked={recalled}
                          onChange={(e) => setRecalled(e.target.checked)}
                        />
                        我的回答覆盖了定义与条件
                      </label>
                    </div>
                  )}
                  <button
                    className="text-button"
                    onClick={() => {
                      setRecalled(false);
                      setRecall("这次未能回忆");
                    }}
                  >
                    未能回忆，按未掌握记录
                  </button>
                </>
              )}
              {s.lessons[t.id]?.done && j === t.blocks.length - 1 && (
                <div className="notice">
                  课程阅读已完成。完成专项练习与复习可继续提升掌握度。
                  <button className="primary" onClick={() => go("bank", t.id)}>
                    进入专项训练
                  </button>
                </div>
              )}
            </div>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <div className="lesson-actions">
              <button
                className="secondary"
                disabled={j === 0}
                onClick={() => setViewBlock(j - 1)}
              >
                <ChevronLeft size={16} />
                上一块
              </button>
              <button
                className="primary"
                disabled={
                  busy ||
                  (b.kind === "recall" && recall.trim().length < 4) ||
                  !!(s.lessons[t.id]?.done && j === t.blocks.length - 1)
                }
                onClick={next}
              >
                {j === t.blocks.length - 1 ? "完成本节" : "继续"}
                <ChevronRight size={16} />
              </button>
            </div>
          </article>
        </div>
      )}
    </>
  );
}
