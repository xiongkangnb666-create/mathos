"use client";
import { useState } from "react";
import { Lightbulb, Star, CheckCircle2, XCircle } from "lucide-react";
import type { Question, Attempt } from "@/lib/types";
import { errorTypes } from "@/lib/types";
import { useLearning, api } from "./context";
import { MathText } from "./math";
import { displayAnswer } from "@/lib/answer";
import type { ActionResult } from "./context";
export function Solver({
  question: q,
  mode = "practice",
  onNext,
  onResult,
}: {
  question: Question;
  mode?: Attempt["mode"];
  onNext?: () => void;
  onResult?: (correct: boolean) => void;
}) {
  const { catalog: c, state: s, act, go } = useLearning(),
    [reaction, setReaction] = useState(-1),
    [answer, setAnswer] = useState(""),
    [hints, setHints] = useState<string[]>([]),
    [solution, setSolution] = useState<Question | null>(null),
    [result, setResult] = useState<ActionResult["result"]>(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [cause, setCause] = useState<string>("题型没识别"),
    [reactionOnly, setReactionOnly] = useState(mode === "reaction");
  const savedHints = s.drafts[q.id]?.hints ?? 0;
  async function restore() {
    try {
      const r = await api<{ hints: string[] }>(
        `/api/hints?id=${encodeURIComponent(q.id)}`,
      );
      setHints(r.hints);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function request(kind: "hint" | "reveal") {
    setBusy(true);
    setError("");
    try {
      const r = await act({ kind, questionId: q.id });
      if (r.hints) setHints(r.hints);
      if (r.solution) setSolution(r.solution);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await act({
        kind: "answer",
        questionId: q.id,
        answer: reactionOnly ? q.reaction[reaction] : answer,
        reaction,
        hints: savedHints,
        revealed: !!solution,
        mode: reactionOnly
          ? "reaction"
          : mode === "reaction"
            ? "practice"
            : mode,
        errorType: cause,
        eventId: crypto.randomUUID(),
      });
      setResult(r.result);
      if (r.result?.solution) setSolution(r.result.solution);
      onResult?.(!!r.result?.correct);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const starred = s.favorites.includes(q.id);
  return (
    <article className="solver surface">
      <div className="section-heading">
        <div className="tags">
          <button className="tag" onClick={() => go("learn", q.topicId)}>
            {c.topics.find((t) => t.id === q.topicId)?.title}
          </button>
          <span className="tag">Level {q.level}</span>
          <span className="tag">
            {c.patterns.find((p) => p.id === q.typeId)?.title}
          </span>
        </div>
        <button
          className={`icon-button ${starred ? "starred" : ""}`}
          aria-label={starred ? "取消收藏题目" : "收藏题目"}
          onClick={() =>
            act({ kind: "favorite", id: q.id }).catch((e) =>
              setError(e.message),
            )
          }
        >
          <Star size={18} />
        </button>
      </div>
      <MathText className="question-prompt" text={q.prompt} />
      <form onSubmit={submit}>
        <fieldset disabled={busy || !!result}>
          <legend>第一反应：优先考虑什么方法？</legend>
          <div className="options">
            {q.reaction.map((x, i) => (
              <label key={i} className={reaction === i ? "selected" : ""}>
                <input
                  type="radio"
                  name={`reaction-${q.id}`}
                  value={i}
                  checked={reaction === i}
                  onChange={() => setReaction(i)}
                  required
                />
                <span className="option-letter">
                  {String.fromCharCode(65 + i)}
                </span>
                {x}
              </label>
            ))}
          </div>
          {!reactionOnly && (
            <label className="answer-field">
              你的答案
              {q.options ? (
                <select
                  required
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                >
                  <option value="">选择答案</option>
                  {q.options.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              ) : (
                <input
                  required
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="支持小数或分数，例如 1/2"
                  autoComplete="off"
                />
              )}
            </label>
          )}
        </fieldset>
        {!result && (
          <div className="solver-actions">
            <button
              className="primary"
              disabled={
                busy || reaction < 0 || (!reactionOnly && !answer.trim())
              }
            >
              {busy ? "正在保存…" : reactionOnly ? "提交第一反应" : "提交答案"}
            </button>
            {!reactionOnly && mode !== "exam" && (
              <button
                type="button"
                className="secondary"
                disabled={busy || savedHints >= 3}
                onClick={() => request("hint")}
              >
                <Lightbulb size={16} />
                提示 {savedHints}/3
              </button>
            )}
            {savedHints >= 3 && !result && mode !== "exam" && (
              <button
                className="text-button"
                type="button"
                disabled={busy}
                onClick={() => request("reveal")}
              >
                查看完整答案
              </button>
            )}
          </div>
        )}
      </form>
      {savedHints > 0 && !hints.length && !result && (
        <button className="text-button" onClick={restore}>
          恢复已使用的提示（记录 {savedHints} 层）
        </button>
      )}
      {hints.map((h, i) => (
        <div className="hint" key={i}>
          <strong>提示 {i + 1}</strong>
          <MathText text={h} />
        </div>
      ))}
      {result && (
        <div
          className={result.correct ? "feedback correct" : "feedback incorrect"}
          role="status"
        >
          {result.correct ? <CheckCircle2 size={22} /> : <XCircle size={22} />}
          <div>
            <strong>{result.correct ? "判断正确" : "这次没有答对"}</strong>
            <p>
              第一反应：{result.reactionCorrect ? "正确" : "需要调整"} ·{" "}
              {result.reaction}
            </p>
            {result.explanation && <p>{result.explanation}</p>}
            {!result.correct && <p>已自动记录错题，复习任务与掌握度已更新。</p>}
          </div>
        </div>
      )}
      {result && !result.correct && (
        <label>
          这次卡在哪里？
          <select
            value={cause}
            onChange={(e) => {
              setCause(e.target.value);
              act({
                kind: "diagnose",
                questionId: q.id,
                errorType: e.target.value,
              }).catch((err) => setError(err.message));
            }}
          >
            {errorTypes.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
      )}
      {result && reactionOnly && (
        <button
          className="primary"
          onClick={() => {
            setReactionOnly(false);
            setResult(undefined);
          }}
        >
          继续完整求解
        </button>
      )}
      {solution && !reactionOnly && mode !== "exam" && (
        <div className="solution">
          <h3>题目翻译</h3>
          <MathText text={solution.translation} />
          <h3>突破口</h3>
          <MathText text={solution.breakthrough} />
          <h3>完整解析 · 正确答案 {displayAnswer(solution.answer)}</h3>
          <ol>
            {solution.steps.map((x, i) => (
              <li key={i}>
                <MathText text={x} />
              </li>
            ))}
          </ol>
          <div className="solution-grid">
            <div>
              <h3>最快解法</h3>
              <MathText text={solution.fastest} />
            </div>
            <div>
              <h3>其他解法</h3>
              <MathText text={solution.alternative} />
            </div>
          </div>
          <h3>常见错误</h3>
          <MathText text={solution.pitfall} />
          <h3>举一反三</h3>
          <MathText text={solution.transfer} />
        </div>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {result && onNext && (
        <button className="primary" onClick={onNext}>
          下一题
        </button>
      )}
    </article>
  );
}
