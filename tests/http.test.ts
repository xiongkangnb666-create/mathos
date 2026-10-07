import { test } from "node:test";
import assert from "node:assert/strict";
import { checkOrigin } from "../src/server/http";
test("origin check works behind Next hostname rewriting and blocks cross-site writes", () => {
  assert.doesNotThrow(() =>
    checkOrigin(
      new Request("http://0.0.0.0:3000/api/action", {
        headers: { host: "localhost:3000", origin: "http://localhost:3000" },
      }),
    ),
  );
  assert.throws(() =>
    checkOrigin(
      new Request("http://localhost:3000/api/action", {
        headers: { host: "localhost:3000", origin: "https://evil.example" },
      }),
    ),
  );
});
