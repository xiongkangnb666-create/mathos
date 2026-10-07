"use client";
import { day, mastery, stats, masteryLabel } from "@/lib/learning";
import { errorTypes } from "@/lib/types";
import { useLearning, Progress } from "./context";
export function Analytics() {
  const { catalog: c, state: s, go, now } = useLearning(),
    n = stats(s),
    trends = Array.from({ length: 30 }, (_, i) => {
      const date = day(new Date(now - (29 - i) * 86400000)),
        a = s.attempts.filter((x) => day(new Date(x.at)) === date);
      return {
        date,
        count: s.metrics?.daily[date]?.attempts ?? a.length,
        correct:
          s.metrics?.daily[date]?.correct ?? a.filter((x) => x.correct).length,
      };
    }),
    max = Math.max(1, ...trends.map((x) => x.count));
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">学习表现 · 方法与记忆</p>
          <h1>学习数据</h1>
          <p className="muted">用训练证据判断掌握程度，找到下一步的重点。</p>
        </div>
      </div>
      <div className="analytics-stats">
        {[
          ["累计学习", `${Math.round(n.seconds / 60)} 分钟`],
          ["今日学习", `${Math.round(n.todaySeconds / 60)} 分钟`],
          ["本周学习", `${Math.round(n.weekSeconds / 60)} 分钟`],
          ["连续学习", `${n.streak} 天`],
          [
            "课程完成",
            `${Object.values(s.lessons).filter((x) => x.done).length}/${c.topics.length}`,
          ],
          ["总答题数", `${n.total} 题`],
          ["正确率", `${n.accuracy}%`],
          ["首次正确率", `${n.firstAccuracy}%`],
          ["复习正确率", `${n.reviewAccuracy}%`],
          ["第一反应", `${n.reaction}%`],
          ["提示使用率", `${n.hintRate}%`],
          ["错题数量", Object.keys(s.mistakes).length],
        ].map(([l, v]) => (
          <div className="surface" key={l}>
            <span className="muted">{l}</span>
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      <section className="surface">
        <div className="section-heading">
          <h2>最近 30 天 · 答题趋势</h2>
          <span className="muted">深绿：正确 · 浅灰：错误</span>
        </div>
        <div
          className="trend"
          role="img"
          aria-label={trends
            .map((x) => `${x.date}答题${x.count}正确${x.correct}`)
            .join("；")}
        >
          {trends.map((x) => (
            <div
              key={x.date}
              title={`${x.date} · ${x.count} 题 · 正确 ${x.correct}`}
            >
              <div
                className="trend-bar"
                style={{ height: `${(x.count / max) * 100}%` }}
              >
                <i
                  style={{
                    height: `${x.count ? (x.correct / x.count) * 100 : 0}%`,
                  }}
                />
              </div>
              <span>{x.date.slice(8)}</span>
            </div>
          ))}
        </div>
      </section>
      <div className="dashboard-columns">
        <section className="surface">
          <h2>知识点掌握度</h2>
          <p className="muted">
            当前极限章节平均{" "}
            {Math.round(
              c.topics.reduce((a, t) => a + mastery(s, t), 0) / c.topics.length,
            )}
            %
          </p>
          {[...c.topics]
            .sort((a, b) => mastery(s, a) - mastery(s, b))
            .map((t) => (
              <button
                className="analytics-row"
                key={t.id}
                onClick={() => go("bank", t.id)}
              >
                <span>
                  {t.title}
                  <small>{masteryLabel(mastery(s, t))}</small>
                </span>
                <Progress value={mastery(s, t)} />
                <b>{mastery(s, t)}%</b>
              </button>
            ))}
        </section>
        <section className="surface">
          <h2>错误原因分布</h2>
          <p className="muted">根据错题医院中确认的诊断分类。</p>
          {errorTypes.map((type) => {
            const count = Object.values(s.mistakes).filter(
              (m) => m.errorType === type,
            ).length;
            return (
              <div className="analytics-row" key={type}>
                <span>{type}</span>
                <Progress
                  value={
                    (count / Math.max(1, Object.keys(s.mistakes).length)) * 100
                  }
                />
                <b>{count}</b>
              </div>
            );
          })}
          <div className="notice">
            掌握度依据课程、主动回忆、独立作答、首次正确、第一反应和复习表现计算。提示与答案揭示会降低独立性权重；时间间隔也会影响评分。
          </div>
        </section>
      </div>
    </>
  );
}
