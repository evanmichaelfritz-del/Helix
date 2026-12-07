import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { jsonColumn } from "./json-column.js";

describe("jsonColumn", () => {
  it("reads sqlite text and leaves a neon jsonb object alone", () => {
    const object = { theme: "light", faceId: true };
    expect(jsonColumn(JSON.stringify(object))).toEqual(object);
    expect(() => JSON.parse(object as never)).toThrow();
    expect(jsonColumn(object)).toBe(object);
    expect(jsonColumn("not-json")).toBeUndefined();
    expect(jsonColumn(null)).toBeNull();
  });

  it("types users.settings as text or jsonb and parses those columns only in jsonColumn", () => {
    const context = readFileSync("server/context.ts", "utf8");
    const row = /export type UserRow = \{[\s\S]*?\n\};/.exec(context)?.[0] ?? "";
    expect(row).toContain("settings: string | Record<string, unknown>;");
    expect(context.match(/JSON\.parse/g) ?? []).toEqual([]);
    expect(context).toContain("jsonColumn(");
    const mappers = readFileSync("server/routes/mappers.ts", "utf8");
    expect(mappers.match(/JSON\.parse/g) ?? []).toEqual([]);
    expect(mappers).toContain("jsonColumn(row.schedule)");
    const helper = readFileSync("server/json-column.ts", "utf8");
    expect(helper.match(/JSON\.parse/g) ?? []).toEqual(["JSON.parse"]);
  });
});
