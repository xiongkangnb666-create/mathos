"use client";
import { createContext, useContext } from "react";
import type { Action, Catalog, StudyState, User, Question } from "@/lib/types";
export interface ActionResult {
  state: StudyState;
  result?: {
    correct: boolean;
    reactionCorrect: boolean;
    reaction: string;
    explanation?: string;
    solution?: Question;
  };
  hints?: string[];
  solution?: Question;
  mastery?: number;
}
export interface LearningContext {
  catalog: Catalog;
  state: StudyState;
  user: User;
  now: number;
  act: (a: Action) => Promise<ActionResult>;
  go: (view: string, id?: string) => void;
  notify: (s: string) => void;
}
export const Context = createContext<LearningContext | null>(null);
export const useLearning = () => {
  const c = useContext(Context);
  if (!c) throw new Error("学习上下文缺失");
  return c;
};
export async function api<T>(url: string, data?: unknown): Promise<T> {
  const r = await fetch(url, {
    method: data === undefined ? "GET" : "POST",
    headers: data === undefined ? {} : { "Content-Type": "application/json" },
    ...(data === undefined ? {} : { body: JSON.stringify(data) }),
  });
  const body = await r.json();
  if (!r.ok) throw new Error(body.error || "请求失败");
  return body;
}
export function Progress({ value }: { value: number }) {
  return (
    <div
      className="progress"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
    >
      <i style={{ width: `${value}%` }} />
    </div>
  );
}
export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="empty">{children}</div>;
}
