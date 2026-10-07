"use client";
import katex from "katex";
export function MathText({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  return (
    <div className={`math-text ${className}`}>
      {text.split(/(\$[^$]+\$)/g).map((part, i) =>
        part.startsWith("$") && part.endsWith("$") ? (
          <span
            className="math-scroll"
            key={i}
            dangerouslySetInnerHTML={{
              __html: katex.renderToString(part.slice(1, -1), {
                throwOnError: false,
                trust: false,
                strict: "ignore",
                output: "htmlAndMathml",
              }),
            }}
          />
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </div>
  );
}
