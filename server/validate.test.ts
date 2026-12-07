import { globSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { cappedArray } from "./validate.js";

function findRouteValidationViolations(file: string, source: string): string[] {
  const hits: string[] = [];
  if (/from\s+["']@hono\/zod-validator["']/.test(source)) {
    hits.push(`${file}: import validate from "../validate.js" instead of "@hono/zod-validator"`);
  }
  if (/\bz\.array\s*\(/.test(source)) {
    hits.push(`${file}: use cappedArray(item, max) from "../validate.js" instead of z.array(...)`);
  }
  if (/\bc\.req\.json\s*\(/.test(source)) {
    hits.push(`${file}: validate JSON bodies with validate("json", schema) instead of c.req.json()`);
  }
  return hits;
}

describe("route validation guardrails", () => {
  it("routes all server/routes schemas through validate() and cappedArray()", () => {
    const files = globSync("server/routes/**/*.ts").sort();
    expect(files.length).toBeGreaterThan(0);
    const violations = files.flatMap((file) =>
      findRouteValidationViolations(file, readFileSync(file, "utf8")),
    );
    expect(violations).toEqual([]);
  });

  it("rejects oversized arrays before running item schemas", () => {
    let itemChecks = 0;
    const item = z.number().refine(() => {
      itemChecks += 1;
      return true;
    });
    const schema = cappedArray(item, 3);
    const res = schema.safeParse([1, 2, 3, 4]);
    expect(res.success).toBe(false);
    expect(itemChecks).toBe(0);
    if (!res.success) {
      expect(res.error.issues[0]?.message).toBe("Array must contain at most 3 element(s)");
    }
    expect(schema.safeParse([1, 2, 3]).success).toBe(true);
    expect(itemChecks).toBe(3);
  });
});
