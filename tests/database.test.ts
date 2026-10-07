import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { emptyState, applyAction } from "../src/lib/learning";
import { catalog } from "../content/curriculum";
test("real PostgreSQL migration + seed + RLS isolation + atomic state projections", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      `create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,raw_user_meta_data jsonb default '{}');create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;grant usage on schema public,auth to anon,authenticated;grant execute on function auth.uid() to anon,authenticated;alter default privileges in schema public grant all on tables to anon,authenticated;`,
    );
    await db.exec(
      readFileSync("supabase/migrations/202610070001_mathos.sql", "utf8"),
    );
    await db.exec(readFileSync("supabase/seed.sql", "utf8"));
    const count = await db.query<{ n: number }>(
      "select count(*)::int n from questions",
    );
    assert.equal(count.rows[0].n, 42);
    const a = randomUUID(),
      b = randomUUID();
    await db.query("insert into auth.users(id) values($1),($2)", [a, b]);
    await db.exec("set role authenticated");
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [a]);
    let s = emptyState("Alice");
    s = applyAction(
      s,
      {
        kind: "answer",
        questionId: "sequence-1",
        answer: "999",
        reaction: 0,
        hints: 0,
        revealed: false,
        mode: "practice",
        errorType: "计算错误",
        eventId: randomUUID(),
      },
      catalog,
    );
    await db.query(
      "select save_learning_state($1::jsonb,0,$2::jsonb,$3::jsonb)",
      [
        JSON.stringify(s),
        JSON.stringify({ sequence: 12 }),
        JSON.stringify({ due: ["sequence-1"] }),
      ],
    );
    assert.equal(
      (await db.query<{ n: number }>("select count(*)::int n from mistakes"))
        .rows[0].n,
      1,
    );
    assert.equal(
      (
        await db.query<{ n: number }>(
          "select count(*)::int n from question_attempts",
        )
      ).rows[0].n,
      1,
    );
    await assert.rejects(
      db.query("select save_learning_state($1::jsonb,0,$2::jsonb,$3::jsonb)", [
        JSON.stringify(s),
        "{}",
        "{}",
      ]),
      /CONFLICT/,
    );
    await assert.rejects(
      db.query("update profiles set is_admin=true where id=$1", [a]),
      /permission denied/,
    );
    await assert.rejects(
      db.query("select save_content_catalog($1::jsonb)", [
        JSON.stringify(catalog),
      ]),
      /FORBIDDEN/,
    );
    await assert.rejects(
      db.query("select _apply_catalog($1::jsonb)", [JSON.stringify(catalog)]),
      /permission denied/,
    );
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [b]);
    for (const t of [
      "learning_state",
      "question_attempts",
      "mistakes",
      "mastery_scores",
      "review_items",
      "daily_tasks",
    ])
      assert.equal(
        (await db.query<{ n: number }>(`select count(*)::int n from ${t}`))
          .rows[0].n,
        0,
        t,
      );
    await assert.rejects(
      db.query(
        "insert into learning_state(user_id,payload) values($1,$2::jsonb)",
        [a, "{}"],
      ),
      /row-level security/,
    );
    await db.exec("reset role");
    await db.query("update profiles set is_admin=true where id=$1", [b]);
    await db.exec("set role authenticated");
    await db.query("select save_content_catalog($1::jsonb)", [
      JSON.stringify(catalog),
    ]);
    await db.exec("set role anon");
    await assert.rejects(
      db.query("select * from learning_state"),
      /permission denied/,
    );
    assert.equal(
      (await db.query<{ n: number }>("select count(*)::int n from chapters"))
        .rows[0].n,
      10,
    );
  } finally {
    await db.close();
  }
});
