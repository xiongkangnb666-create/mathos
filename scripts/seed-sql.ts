import { writeFileSync } from "node:fs";
import { catalog } from "../content/curriculum";
import { catalogSchema, validateRelations } from "../src/server/validation";
const c = catalogSchema.parse(catalog);
validateRelations(c);
writeFileSync(
  "supabase/seed.sql",
  `-- Generated from reviewed curriculum; idempotent content-only import.\nselect public._apply_catalog($mathos$${JSON.stringify(c)}$mathos$::jsonb);\n`,
);
console.log(
  `Seed: ${c.topics.length} topics, ${c.topics.reduce((n, t) => n + t.blocks.length, 0)} blocks, ${c.questions.length} questions, ${c.formulas.length} formulas.`,
);
