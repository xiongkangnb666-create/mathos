"use client";
import {
  ArrowRight,
  Clock,
  Target,
  Flame,
  CheckCircle2,
  BookOpen,
  RotateCcw,
} from "lucide-react";
import { dailyTasks, mastery, masteryLabel, stats, day } from "@/lib/learning";
import { useLearning, Progress, Empty } from "./context";
export function Dashboard() {
  const { catalog: c, state: s, go, now } = useLearning(),
    d = dailyTasks(s, c, new Date(now)),
    n = stats(s),
    done = Object.values(s.lessons).filter((x) => x.done).length,
    totalMastery = Math.round(
      c.topics.reduce((n, t) => n + mastery(s, t), 0) / c.topics.length,
    ),
    today = day(),
    trained = new Set(
      s.attempts
        .filter(
          (x) =>
            day(new Date(x.at)) === today &&
            x.mode !== "reaction" &&
            d.training.includes(x.questionId),
        )
        .map((x) => x.questionId),
    ).size,
    target = d.learn || d.reinforce || d.weak[0] || c.topics[0];
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">
            {new Intl.DateTimeFormat("zh-CN", {
              month: "long",
              day: "numeric",
              weekday: "long",
              timeZone: "Asia/Shanghai",
            }).format(new Date())}
          </p>
          <h1>{s.settings.name}，今天也向前一步。</h1>
          <p className="muted">先处理快遗忘的知识，再把薄弱点练扎实。</p>
        </div>
        <span className="pill">
          极限与连续 · 第 {Math.min(done + 1, 14)} / 14 节
        </span>
      </div>
      <section className="continue-panel">
        <div className="continue-copy">
          <span className="eyebrow">当前最值得做的事</span>
          <h2>
            {d.due.length
              ? "复习到期题目"
              : d.weak.length
                ? `强化${d.weak[0].title}`
                : d.learn
                  ? `学习${d.learn.title}`
                  : `巩固${target.title}`}
          </h2>
          <p>
            {d.due.length
              ? `${d.due.length} 道题已到复习时间。先主动回忆，再独立求解。`
              : target.cue}
          </p>
          <button
            className="primary"
            onClick={() => go(d.next.view, d.next.id)}
          >
            继续学习
            <ArrowRight size={18} />
          </button>
          <span className="inline-meta">
            <Clock size={15} /> 建议投入 {s.plan.minutes} 分钟
          </span>
        </div>
        <div className="limit-art" aria-hidden="true">
          <svg viewBox="0 0 340 170">
            <path d="M25 140H325M45 155V15" className="axis" />
            <path
              d="M45 126C90 78 120 65 175 53S275 44 320 42"
              className="curve"
            />
            <path d="M45 40H320M235 140V40" className="dashed" />
            <circle cx="235" cy="46" r="5" />
            <text x="255" y="31">
              L
            </text>
            <text x="225" y="160">
              x → a
            </text>
          </svg>
          <span>理解趋势，抓住本质。</span>
        </div>
      </section>
      <div className="stat-strip">
        {[
          [<BookOpen key="1" size={18} />, "课程进度", `${done}/14`],
          [<Target key="2" size={18} />, "总体掌握度", `${totalMastery}%`],
          [
            <CheckCircle2 key="3" size={18} />,
            "今日答题",
            `${n.today} 题 · ${n.todayAccuracy}%`,
          ],
          [<Flame key="4" size={18} />, "连续学习", `${n.streak} 天`],
        ].map(([icon, label, value], i) => (
          <div key={i}>
            {icon}
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="dashboard-columns">
        <section className="surface">
          <div className="section-heading">
            <h2>今天的学习路径</h2>
            <span className="muted">
              {Math.round(
                Math.min(1, trained / Math.max(1, d.training.length)) * 100,
              )}
              % 完成
            </span>
          </div>
          <Progress
            value={Math.round(
              Math.min(1, trained / Math.max(1, d.training.length)) * 100,
            )}
          />
          <div className="task-row">
            <span className="task-index">01</span>
            <div>
              <strong>
                {d.learn
                  ? `理解 · ${d.learn.title}`
                  : "独立作答 · 巩固已学知识"}
              </strong>
              <p>先直觉与图像，再进入数学语言</p>
            </div>
            <button
              className="secondary"
              onClick={() => go(d.learn ? "learn" : "bank", target.id)}
            >
              开始
            </button>
          </div>
          <div className="task-row">
            <span className="task-index">02</span>
            <div>
              <strong>第一反应 · 方法选择</strong>
              <p>先判断题型，不急着计算</p>
            </div>
            <button
              className="secondary"
              onClick={() => go("reaction", target.id)}
            >
              训练
            </button>
          </div>
          <div className="task-row">
            <span className="task-index">03</span>
            <div>
              <strong>
                专项练习 · {Math.max(1, d.training.length)} 道代表题
              </strong>
              <p>依据当前薄弱点安排训练</p>
            </div>
            <button className="secondary" onClick={() => go("bank", "daily")}>
              做题
            </button>
          </div>
          <div className="task-row">
            <span className="task-index">04</span>
            <div>
              <strong>间隔复习 · {d.due.length} 道到期</strong>
              <p>答错缩短间隔，独立答对延长间隔</p>
            </div>
            <button className="secondary" onClick={() => go("review")}>
              复习
            </button>
          </div>
        </section>
        <section className="surface">
          <div className="section-heading">
            <h2>优先强化</h2>
            <button className="text-button" onClick={() => go("analytics")}>
              查看数据
            </button>
          </div>
          {d.weak.length ? (
            d.weak.slice(0, 3).map((t) => (
              <button
                className="weak-row"
                key={t.id}
                onClick={() => go("bank", t.id)}
              >
                <span>
                  <strong>{t.title}</strong>
                  <small>{masteryLabel(mastery(s, t))}</small>
                </span>
                <b>{mastery(s, t)}%</b>
                <Progress value={mastery(s, t)} />
              </button>
            ))
          ) : (
            <Empty>完成练习后，这里会显示需要优先强化的知识。</Empty>
          )}
          <div className="section-heading spaced">
            <h2>最近错题</h2>
            <RotateCcw size={17} />
          </div>
          {Object.values(s.mistakes)
            .sort((a, b) => b.lastAt.localeCompare(a.lastAt))
            .slice(0, 2)
            .map((m) => (
              <button
                className="list-row"
                key={m.questionId}
                onClick={() => go("question", m.questionId)}
              >
                <span>
                  {
                    c.topics.find(
                      (t) =>
                        t.id ===
                        c.questions.find((q) => q.id === m.questionId)?.topicId,
                    )?.title
                  }
                  <small>
                    {m.errorType} · {m.status}
                  </small>
                </span>
                <ArrowRight size={16} />
              </button>
            ))}
          {!Object.keys(s.mistakes).length && (
            <p className="muted">答错后自动进入错题医院。</p>
          )}
        </section>
      </div>
      <section className="surface">
        <div className="section-heading">
          <h2>知识掌握概览</h2>
          <span className="muted">
            本周学习 {Math.round(n.weekSeconds / 60)} 分钟
          </span>
        </div>
        <div className="mastery-mini">
          {c.topics.map((t) => (
            <button key={t.id} onClick={() => go("learn", t.id)}>
              <span>{t.title}</span>
              <Progress value={mastery(s, t)} />
              <small>{mastery(s, t)}%</small>
            </button>
          ))}
        </div>
      </section>
    </>
  );
}
