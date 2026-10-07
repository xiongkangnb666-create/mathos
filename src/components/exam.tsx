"use client";
import { useEffect, useState } from "react";
import { useLearning } from "./context";
import { Solver } from "./solver";
export function Exam() {
  const { catalog: c, go } = useLearning(),
    [started, setStarted] = useState(false),
    [ids, setIds] = useState<string[]>([]),
    [index, setIndex] = useState(0),
    [results, setResults] = useState<boolean[]>([]),
    [remaining, setRemaining] = useState(1800);
  useEffect(() => {
    if (!started || index >= ids.length) return;
    const timer = setInterval(
      () => setRemaining((x) => Math.max(0, x - 1)),
      1000,
    );
    return () => clearInterval(timer);
  }, [started, index, ids.length]);
  if (!started)
    return (
      <section className="surface exam-intro">
        <p className="eyebrow">模块模拟 · 原创题</p>
        <h1>30 分钟 · 10 道题</h1>
        <p>
          覆盖极限模块，练习方法选择与独立计算。训练期间隐藏提示和解析，答题记录正常保存。
        </p>
        <button
          className="primary"
          onClick={() => {
            setIds(
              [...c.questions]
                .sort(() => Math.random() - 0.5)
                .slice(0, 10)
                .map((q) => q.id),
            );
            setStarted(true);
          }}
        >
          开始模拟
        </button>
      </section>
    );
  if (index >= ids.length || remaining === 0)
    return (
      <section className="surface exam-intro">
        <h1>模拟结束</h1>
        <p>
          独立正确 {results.filter(Boolean).length}/10 · 已作答 {results.length}
          /10
        </p>
        <p>答题记录、错题与复习任务已更新。</p>
        <button className="primary" onClick={() => go("mistakes")}>
          诊断错题
        </button>
      </section>
    );
  return (
    <>
      <div className="section-heading">
        <h1>第 {index + 1} / 10 题</h1>
        <span className="pill">
          剩余 {Math.floor(remaining / 60)}:
          {String(remaining % 60).padStart(2, "0")}
        </span>
      </div>
      <Solver
        key={ids[index]}
        question={c.questions.find((q) => q.id === ids[index])!}
        mode="exam"
        onResult={(x) => setResults((r) => [...r, x])}
        onNext={() => setIndex((x) => x + 1)}
      />
    </>
  );
}
