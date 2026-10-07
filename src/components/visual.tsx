"use client";
import { useState } from "react";
export function Visual({ kind }: { kind: string }) {
  const [v, setV] = useState(45),
    x = v / 100,
    points = (f: (x: number) => number) =>
      Array.from({ length: 200 }, (_, i) => {
        const z = -2 + i / 50;
        return `${i ? "L" : "M"}${50 + (z + 2) * 85},${130 - f(z) * 30}`;
      }).join(" ");
  let label = "距离目标点的距离",
    info = "",
    curve = "";
  if (kind === "sequence") {
    label = "观察到第 n 项";
    const n = Math.max(1, v);
    info = `aₙ = 2 + 1/n；n = ${n}，当前值 ${(2 + 1 / n).toFixed(4)}。误差随 n 增大而缩小。`;
  } else if (kind === "squeeze") {
    info = `当前振荡幅度 = ${x.toFixed(2)}；无论内部怎样振荡，|x·sin(1/x)| ≤ |x|。`;
    curve = points((z) => (z === 0 ? 0 : z * Math.sin(1 / z)));
  } else if (kind === "sides") {
    label = "靠近 0 的距离";
    info = `左侧 x=-${x.toFixed(2)}，|x|/x=-1；右侧 x=${x.toFixed(2)}，|x|/x=1。两侧始终不同，双侧极限不存在。`;
    curve = "M50 160H219M221 100H390";
  } else if (kind === "continuity") {
    label = "设置接点 f(0) 的高度";
    info = `附近曲线趋于 1；点值设置为 ${(x * 2).toFixed(2)}。只有点值等于 1 时才连续。`;
    curve = points((z) => 1 + (z * z) / 5);
  } else if (kind === "taylor") {
    info =
      x === 0
        ? "x→0 时原比值趋于 1/2，但原比值在 x=0 未定义。曲线展示分子 eˣ−1−x。"
        : `x = ${x.toFixed(2)}；(eˣ−1−x)/x² ≈ ${((Math.exp(x) - 1 - x) / (x * x)).toFixed(4)}。曲线展示分子，归一化后的比值趋于 0.5。`;
    curve = points((z) => Math.exp(z) - 1 - z);
  } else {
    info =
      x === 0
        ? "原式在 x=1 没有定义，但附近的函数值趋向 2。"
        : `x = 1 + ${x.toFixed(2)}；(x²−1)/(x−1) = ${(2 + x).toFixed(2)}，靠近 x=1 时趋于 2。`;
    curve = points((z) => 2 + z);
  }
  return (
    <div className="visual-box">
      <svg viewBox="0 0 430 220" role="img" aria-label={info}>
        <path
          d={
            kind === "sequence"
              ? "M30 140H410M30 190V20"
              : "M30 130H410M220 195V20"
          }
          className="axis"
        />
        {kind === "sequence" ? (
          <>
            {Array.from({ length: Math.max(1, Math.min(v, 50)) }, (_, i) => (
              <circle
                key={i}
                cx={40 + i * 7}
                cy={140 - (2 + 1 / (i + 1)) * 35}
                r="3"
                className="plot-dot"
              />
            ))}
            <path d="M30 70H410" className="dashed" />
          </>
        ) : (
          <>
            <path d={curve} className="curve" />
            {kind === "squeeze" && (
              <path
                d={`${points((z) => Math.abs(z))} ${points((z) => -Math.abs(z))}`}
                className="dashed"
              />
            )}
            {(kind === "continuity" || kind === "limit") && (
              <circle
                cx={220}
                cy={kind === "limit" ? 70 : 100}
                r={5}
                className="hole"
              />
            )}
            {kind === "sides" && (
              <>
                <circle cx={220} cy={100} r={5} className="hole" />
                <circle cx={220} cy={160} r={5} className="hole" />
                <circle cx={220 - x * 85} cy={160} r={6} className="plot-dot" />
              </>
            )}
            {!(kind === "limit" && x === 0) && (
              <circle
                cx={kind === "continuity" ? 220 : 220 + x * 85}
                cy={
                  kind === "continuity"
                    ? 130 - x * 60
                    : 130 -
                      (kind === "limit"
                        ? 2 + x
                        : kind === "taylor"
                          ? Math.exp(x) - 1 - x
                          : kind === "sides"
                            ? 1
                            : x === 0
                              ? 0
                              : x * Math.sin(1 / x)) *
                        30
                }
                r="6"
                className="plot-dot"
              />
            )}
          </>
        )}
      </svg>
      <label>
        {label}
        <input
          type="range"
          min={kind === "sequence" || kind === "sides" ? 1 : 0}
          max={kind === "sequence" ? 50 : 100}
          value={v}
          onChange={(e) => setV(+e.target.value)}
        />
      </label>
      <p>{info}</p>
    </div>
  );
}
