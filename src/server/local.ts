import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import {
  randomBytes,
  scryptSync,
  timingSafeEqual,
  createHash,
  randomUUID,
} from "node:crypto";
import type { Catalog, StudyState, User } from "../lib/types";
let db: DatabaseSync | undefined;
export function localDb() {
  if (db) return db;
  const dir = resolve(process.env.MATHOS_DATA_DIR || "data");
  mkdirSync(dir, { recursive: true });
  db = new DatabaseSync(resolve(dir, "mathos.sqlite"));
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
  CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE,password TEXT NOT NULL,name TEXT NOT NULL,admin INTEGER DEFAULT 0);
  CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS learning_state(user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,version INTEGER NOT NULL,payload TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS question_attempts(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,payload TEXT NOT NULL);
  CREATE INDEX IF NOT EXISTS attempts_user ON question_attempts(user_id);
  CREATE TABLE IF NOT EXISTS catalog(id INTEGER PRIMARY KEY CHECK(id=1),payload TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS rate_limits(key TEXT PRIMARY KEY,count INTEGER NOT NULL,expires INTEGER NOT NULL);`);
  return db;
}
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
function passwordHash(
  password: string,
  salt = randomBytes(16).toString("hex"),
) {
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}
function verify(password: string, encoded: string) {
  const [salt, key] = encoded.split(":");
  return timingSafeEqual(
    Buffer.from(key, "hex"),
    Buffer.from(passwordHash(password, salt).split(":")[1], "hex"),
  );
}
export function localAuth(email: string, password: string, name?: string) {
  const d = localDb();
  if (name !== undefined) {
    try {
      d.prepare(
        "INSERT INTO users(id,email,password,name) VALUES(?,?,?,?)",
      ).run(randomUUID(), email, passwordHash(password), name);
    } catch {
      throw new Error("该邮箱无法注册，请尝试登录或使用其他邮箱");
    }
  }
  const row = d.prepare("SELECT * FROM users WHERE email=?").get(email) as
    | {
        id: string;
        password: string;
        email: string;
        name: string;
        admin: number;
      }
    | undefined;
  if (!row || !verify(password, row.password))
    throw new Error("邮箱或密码不正确");
  const token = randomBytes(32).toString("hex");
  d.prepare("DELETE FROM sessions WHERE expires<?").run(Date.now());
  d.prepare("INSERT INTO sessions VALUES(?,?,?)").run(
    hash(token),
    row.id,
    Date.now() + 30 * 86400000,
  );
  return {
    token,
    user: { id: row.id, email: row.email, name: row.name, admin: !!row.admin },
  };
}
export function localUser(token: string): User | null {
  const row = localDb()
    .prepare(
      "SELECT u.id,u.email,u.name,u.admin FROM sessions s JOIN users u ON s.user_id=u.id WHERE s.token=? AND s.expires>?",
    )
    .get(hash(token), Date.now()) as
    { id: string; email: string; name: string; admin: number } | undefined;
  return row ? { ...row, admin: !!row.admin } : null;
}
export function localLogout(token: string) {
  localDb().prepare("DELETE FROM sessions WHERE token=?").run(hash(token));
}
export function localLoad(userId: string) {
  const row = localDb()
    .prepare("SELECT payload FROM learning_state WHERE user_id=?")
    .get(userId) as { payload: string } | undefined;
  return row ? (JSON.parse(row.payload) as StudyState) : null;
}
export function localSave(userId: string, s: StudyState, expected: number) {
  const d = localDb();
  d.exec("BEGIN IMMEDIATE");
  try {
    const row = d
      .prepare("SELECT version FROM learning_state WHERE user_id=?")
      .get(userId) as { version: number } | undefined;
    if ((row?.version ?? 0) !== expected) throw new Error("CONFLICT");
    d.prepare(
      "INSERT INTO learning_state VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET version=excluded.version,payload=excluded.payload",
    ).run(userId, s.version, JSON.stringify(s));
    const insert = d.prepare(
      "INSERT OR IGNORE INTO question_attempts VALUES(?,?,?)",
    );
    for (const a of s.attempts) insert.run(a.id, userId, JSON.stringify(a));
    d.prepare("UPDATE users SET name=? WHERE id=?").run(
      s.settings.name,
      userId,
    );
    d.exec("COMMIT");
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}
export function localCatalog(): Catalog | null {
  const row = localDb()
    .prepare("SELECT payload FROM catalog WHERE id=1")
    .get() as { payload: string } | undefined;
  return row ? JSON.parse(row.payload) : null;
}
export function localSaveCatalog(c: Catalog) {
  localDb()
    .prepare(
      "INSERT INTO catalog VALUES(1,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload",
    )
    .run(JSON.stringify(c));
}
export function localRate(key: string) {
  const d = localDb(),
    k = hash(key),
    now = Date.now();
  d.prepare("DELETE FROM rate_limits WHERE expires<?").run(now);
  d.prepare(
    "INSERT INTO rate_limits VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1",
  ).run(k, now + 600000);
  const row = d.prepare("SELECT count FROM rate_limits WHERE key=?").get(k) as {
    count: number;
  };
  if (row.count > 15) throw new Error("尝试次数过多，请十分钟后再试");
}
