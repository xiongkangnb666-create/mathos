export type BlockKind =
  | "text"
  | "intuition"
  | "formula"
  | "warning"
  | "example"
  | "question"
  | "visualization"
  | "recall"
  | "summary";
export interface Block {
  id: string;
  kind: BlockKind;
  title: string;
  body: string;
  questionId?: string;
  visual?: "limit" | "sequence" | "squeeze" | "continuity" | "taylor" | "sides";
}
export interface Topic {
  id: string;
  title: string;
  order: number;
  chapterId: string;
  prerequisites: string[];
  cue: string;
  minutes: number;
  blocks: Block[];
}
export interface Question {
  id: string;
  topicId: string;
  typeId: string;
  level: number;
  prompt: string;
  options?: string[];
  answer: string;
  numeric?: boolean;
  reaction: string[];
  reactionAnswer: number;
  hints: string[];
  translation: string;
  breakthrough: string;
  steps: string[];
  fastest: string;
  alternative: string;
  pitfall: string;
  transfer: string;
}
export interface Pattern {
  id: string;
  title: string;
  feature: string;
  reaction: string;
  methods: string[];
  avoid: string;
  steps: string[];
  topicIds: string[];
}
export interface Formula {
  id: string;
  topicId: string;
  name: string;
  latex: string;
  meaning: string;
  conditions: string;
  cue: string;
  cannot: string;
  mistake: string;
  related: string[];
}
export interface Catalog {
  topics: Topic[];
  questions: Question[];
  patterns: Pattern[];
  formulas: Formula[];
  chapters: {
    id: string;
    title: string;
    topics: string[];
    available: boolean;
  }[];
}
export const errorTypes = [
  "概念不清",
  "公式忘记",
  "条件遗漏",
  "题型没识别",
  "方法选错",
  "推导错误",
  "计算错误",
  "粗心",
  "综合能力不足",
] as const;
export interface Attempt {
  id: string;
  questionId: string;
  topicId: string;
  answer: string;
  correct: boolean;
  reactionCorrect: boolean;
  hints: number;
  revealed: boolean;
  first?: boolean;
  level?: number;
  mode: "practice" | "review" | "reaction" | "exam";
  errorType: string;
  at: string;
}
export interface Mistake {
  questionId: string;
  errors: number;
  streak: number;
  status: "未解决" | "正在巩固" | "已掌握";
  lastAnswer: string;
  errorType: string;
  lastAt: string;
}
export interface Review {
  questionId: string;
  topicId: string;
  due: string;
  stage: number;
  interval: number;
  lastCorrect?: boolean;
}
export interface LessonProgress {
  block: number;
  done: boolean;
  recallCorrect: number;
  recallTotal: number;
  updatedAt: string;
}
export interface Metrics {
  topic?: Record<string, { firstTotal: number; firstCredit: number }>;
  total: number;
  correct: number;
  firstTotal: number;
  firstCorrect: number;
  reviewTotal: number;
  reviewCorrect: number;
  reactionTotal: number;
  reactionCorrect: number;
  hinted: number;
  seen: string[];
  daily: Record<string, { attempts: number; correct: number; seconds: number }>;
}
export interface StudyState {
  version: number;
  lessons: Record<string, LessonProgress>;
  attempts: Attempt[];
  mistakes: Record<string, Mistake>;
  reviews: Record<string, Review>;
  drafts: Record<string, { hints: number; revealed: boolean }>;
  metrics?: Metrics;
  timeEvents?: string[];
  favorites: string[];
  sessions: { id: string; date: string; seconds: number }[];
  plan: { days: number; minutes: number; start: string };
  settings: { theme: "light" | "dark" | "system"; name: string };
}
export interface User {
  id: string;
  email: string;
  name: string;
  admin: boolean;
}
export type Action =
  | { kind: "lesson"; topicId: string; block: number; recall?: boolean }
  | {
      kind: "answer";
      questionId: string;
      answer: string;
      reaction: number;
      hints: number;
      revealed: boolean;
      mode: Attempt["mode"];
      errorType: string;
      eventId: string;
    }
  | { kind: "favorite"; id: string }
  | { kind: "settings"; theme: StudyState["settings"]["theme"]; name: string }
  | { kind: "plan"; days: number; minutes: number }
  | { kind: "time"; seconds: number; eventId: string }
  | { kind: "diagnose"; questionId: string; errorType: string }
  | { kind: "hint" | "reveal"; questionId: string };
