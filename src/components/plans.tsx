"use client";
import { useState } from "react";
import { day, dailyTasks } from "@/lib/learning";
import { useLearning } from "./context";
export function Plans() {
  const { state: s, catalog: c, act, go, notify } = useLearning(),
    [days, setDays] = useState(s.plan.days),
    [minutes, setMinutes] = useState(s.plan.minutes),
    d = dailyTasks(s, c);
  async function save() {
    try {
      await act({ kind: "plan", days, minutes });
      notify("学习计划已保存，今日推荐已更新。");
    } catch (e) {
      notify((e as Error).message);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">有节奏地学 · 用表现调整</p>
          <h1>学习计划</h1>
          <p className="muted">
            每天先复习，再学新内容。前置知识未掌握时，自动增加训练。
          </p>
        </div>
      </div>
      <div className="plan-grid">
        {[
          [20, "20 天强化", 50],
          [30, "30 天进阶", 40],
          [60, "60 天系统", 35],
        ].map(([n, title, m]) => (
          <button
            className={`surface plan-card ${days === n ? "chosen" : ""}`}
            key={n}
            onClick={() => {
              setDays(+n);
              setMinutes(+m);
            }}
          >
            <h2>{title}</h2>
            <p>每天约 {m} 分钟</p>
            <span>极限模块学习 + 代表题 + 动态复习</span>
          </button>
        ))}
      </div>
      <section className="surface">
        <h2>自定义节奏</h2>
        <div className="filters">
          <label>
            计划天数
            <input
              type="number"
              min={7}
              max={365}
              value={days}
              onChange={(e) => setDays(+e.target.value)}
            />
          </label>
          <label>
            每日分钟
            <input
              type="number"
              min={10}
              max={240}
              value={minutes}
              onChange={(e) => setMinutes(+e.target.value)}
            />
          </label>
        </div>
        <button className="primary" onClick={save}>
          保存计划
        </button>
        <p className="muted">
          当前计划从 {s.plan.start} 开始；保存会以今日 {day()} 重新开始。
        </p>
      </section>
      <section className="surface">
        <h2>今天实际要做的事</h2>
        <p className="muted">
          计划第 {d.pace.index}/{s.plan.days} 天 · 阶段目标 {d.pace.expected} 节
          · 已完成 {d.pace.done} 节 · 剩余 {d.pace.remaining} 天
        </p>
        {d.pace.behind > 0 && (
          <div className="notice">
            还差 {d.pace.behind}{" "}
            节达到当前阶段目标。先处理到期复习，再从下方进入当前课程。
          </div>
        )}
        <div className="task-row">
          <div>
            <strong>
              {d.learn ? d.learn.title : d.reinforce?.title || "巩固薄弱知识"}
            </strong>
            <p>课程每次一个教学块</p>
          </div>
          <button
            className="secondary"
            onClick={() =>
              go(d.learn ? "learn" : "bank", d.learn?.id || d.reinforce?.id)
            }
          >
            进入
          </button>
        </div>
        <div className="task-row">
          <div>
            <strong>专项题与第一反应</strong>
            <p>每日目标 {d.training.length} 道，根据薄弱点推荐</p>
          </div>
          <button className="secondary" onClick={() => go("bank", "daily")}>
            训练
          </button>
        </div>
        <div className="task-row">
          <div>
            <strong>{d.due.length} 道到期复习</strong>
            <p>间隔依据表现独立调整</p>
          </div>
          <button className="secondary" onClick={() => go("review")}>
            复习
          </button>
        </div>
      </section>
    </>
  );
}
