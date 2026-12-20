import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  GLASS_PRESS_CLASS,
  GLASS_PRESS_HOLD_MS,
  GLASS_PRESS_SELECTOR,
  GLASS_PRESS_TARGETS,
  GLASS_RIPPLE_ACCENT_PCT,
  GLASS_RIPPLE_CLASS,
  GLASS_RIPPLE_MS,
  glassEffectsReduced,
  rippleOrigin,
} from "./glass-press.ts";

const LOCKED_TARGETS = [
  ".btn",
  ".tabs button",
  ".subnav a",
  ".toggle button",
  ".quick-log-btn",
  ".expand-btn",
  ".day-pill",
  ".time-pill",
  ".fab",
  ".fab-item",
  ".stepper button",
  ".cal-nav button",
  ".theme-open",
  ".theme-pick",
] as const;

describe("glass-press lock", () => {
  it("keeps the signed glass-press selector list", () => {
    expect([...GLASS_PRESS_TARGETS]).toEqual([...LOCKED_TARGETS]);
    expect(GLASS_PRESS_SELECTOR).toBe(LOCKED_TARGETS.join(", "));
    expect(GLASS_PRESS_CLASS).toBe("is-pressing");
    expect(GLASS_RIPPLE_CLASS).toBe("is-rippling");
    expect(GLASS_PRESS_HOLD_MS).toBe(320);
    expect(GLASS_RIPPLE_MS).toBe(320);
    expect(GLASS_RIPPLE_MS).toBeGreaterThanOrEqual(280);
    expect(GLASS_RIPPLE_MS).toBeLessThanOrEqual(400);
    expect(GLASS_RIPPLE_ACCENT_PCT).toBeGreaterThanOrEqual(30);
    expect(GLASS_RIPPLE_ACCENT_PCT).toBeLessThanOrEqual(40);
    expect(GLASS_RIPPLE_ACCENT_PCT).toBe(36);
  });

  it("skips ripple when html.reduce-effects or prefers-reduced-motion", () => {
    const html = { classList: { contains: (name: string) => name === "reduce-effects" } };
    expect(glassEffectsReduced(html, null)).toBe(true);
    const quiet = { classList: { contains: () => false } };
    expect(glassEffectsReduced(quiet, () => ({ matches: true }))).toBe(true);
    expect(glassEffectsReduced(quiet, () => ({ matches: false }))).toBe(false);
    expect(glassEffectsReduced(quiet, null)).toBe(false);
  });

  it("places the ripple at pointerdown clientX/Y", () => {
    const el = {
      getBoundingClientRect: () => ({ left: 10, top: 20, width: 100, height: 50 }),
    };
    expect(rippleOrigin(el, { clientX: 60, clientY: 45 } as unknown as Event)).toEqual({ x: "50%", y: "50%" });
    expect(rippleOrigin(el, { clientX: 10, clientY: 20 } as unknown as Event)).toEqual({ x: "0%", y: "0%" });
    expect(rippleOrigin(el, { type: "click" } as Event)).toEqual({ x: "50%", y: "50%" });
  });

  it("maps James Labi rim, soft press, mint ripple, and mint active onto CSS tokens", () => {
    const css = readFileSync("src/styles.css", "utf8");
    const binder = readFileSync("src/lib/glass-press.ts", "utf8");
    const pkg = readFileSync("package.json", "utf8");

    expect(css).toMatch(/--glass-inset:\s*inset 0 2px 0/);
    expect(css).toMatch(/--glass-press-scale:\s*0\.96/);
    expect(css).toMatch(/html\.reduce-effects \{[\s\S]*?--glass-press-scale:\s*1/);
    expect(css).toMatch(/\.btn:active, \.btn\.is-pressing \{ transform: scale\(var\(--glass-press-scale\)\)/);
    expect(css).toMatch(/transform 0\.28s var\(--spring\)/);
    expect(css).toMatch(/@keyframes glass-ripple/);
    expect(css).toMatch(/@keyframes glass-mint-fill/);
    expect(css).toMatch(new RegExp(`animation: glass-ripple ${GLASS_RIPPLE_MS}ms ease-out`));
    expect(css).toMatch(new RegExp(`animation: glass-mint-fill ${GLASS_RIPPLE_MS}ms ease-out`));
    expect(css).toMatch(/\.tabs button \{[\s\S]*?background 320ms ease-out/);
    expect(css).toMatch(/\.tabs button \{[\s\S]*?background: var\(--glass\)/);
    expect(css).toMatch(/\.subnav a \{[\s\S]*?background 320ms ease-out/);
    expect(css).toMatch(/\.subnav a \{[\s\S]*?color: var\(--muted\)/);
    expect(css).toMatch(/\.subnav a \{[\s\S]*?border: 1px solid var\(--line\)/);
    expect(css).toMatch(/\.subnav a \{[\s\S]*?background: var\(--glass\)/);
    expect(css).not.toMatch(/glass-ripple 1[0-9]{3,}ms|glass-mint-fill 1[0-9]{3,}ms|1\.5s/);
    expect(css).toMatch(
      new RegExp(`color-mix\\(in srgb, var\\(--accent\\) ${GLASS_RIPPLE_ACCENT_PCT}%, transparent\\)`),
    );
    expect(css).toMatch(/circle at var\(--ripple-x, 50%\) var\(--ripple-y, 50%\)/);
    expect(css).toMatch(/\.reduce-effects \.is-rippling::before \{[\s\S]*?animation: none/);
    expect(css).toMatch(/prefers-reduced-motion: reduce[\s\S]*?\.is-rippling::before \{[\s\S]*?animation: none/);
    expect(css).toMatch(/\.reduce-effects \.btn,[\s\S]*?background: var\(--primary\)/);
    expect(css).toMatch(/\.reduce-effects \.tabs button\.on,[\s\S]*?var\(--accent\)/);
    expect(css).toMatch(/\.reduce-effects \.subnav a\.on,[\s\S]*?var\(--accent\)/);
    expect(css).toMatch(/\.tabs button\.on,[\s\S]*?\.tabs button\.active,[\s\S]*?var\(--accent\)/);
    expect(css).toMatch(/\.subnav a\.on,[\s\S]*?\.subnav a\.active,[\s\S]*?var\(--accent\)/);
    expect(css).toMatch(/\.subnav a\.on,[\s\S]*?\.subnav a\.active,[\s\S]*?var\(--glass-inset\)/);
    expect(css).toMatch(/\.day-pill\.on, \.time-pill\.on[\s\S]*?var\(--accent\)/);
    expect(css).toMatch(/\.toggle button\.on,[\s\S]*?var\(--accent\)/);
    expect(css).toMatch(/\.theme-pick\.on,[\s\S]*?var\(--accent\)/);
    expect(css).toMatch(/\.chrome \{[\s\S]*?backdrop-filter: var\(--glass-blur\)/);
    expect(css).toMatch(/--glass-blur:\s*blur\(22px\)/);
    expect(css).toMatch(/^\.card \{[\s\S]*?background:\s*var\(--solid\)/m);
    expect(binder).toMatch(/glassEffectsReduced\(\)/);
    expect(binder).toMatch(/clientX/);
    expect(binder).toMatch(/--ripple-x/);
    expect(binder).toMatch(/GLASS_RIPPLE_CLASS/);
    expect(binder).toMatch(/GLASS_PRESS_CLASS/);
    expect(pkg).not.toMatch(/framer-motion/);
  });

  it("lists every GLASS_PRESS_TARGETS entry in each shared glass-press CSS block", () => {
    expect(missingGlassPressSelectors(readFileSync("src/styles.css", "utf8"), GLASS_PRESS_TARGETS)).toEqual([]);
  });
});

// Glass-pill 2D (#37), before #38 put `.subnav a` on the six blocks.
const PRE_SUBNAV_STYLES = "36b0fcb8382053aed55bbe31ba876c49d2e5ead9";

describe("glass-press CSS mutations", () => {
  const css = readFileSync("src/styles.css", "utf8");

  it("passes an earlier .btn{position:relative} rule before the real block", () => {
    expect(missingGlassPressSelectors(`.btn{position:relative}\n${css}`, GLASS_PRESS_TARGETS)).toEqual([]);
  });

  it("passes a selector list that follows a closing brace", () => {
    const sample = "@media (min-width: 1px) {\n  .x { color: red; }\n}\n.btn, .fab { position: relative; }\n";
    const selectors = cssRules(sample).find((rule) => rule.body.includes("position"))?.selectors;
    expect(selectors).toEqual([".btn", ".fab"]);
  });

  it("fails when .day-pill survives only as an inline comment", () => {
    const mutated = replaceOnce(
      css,
      ".expand-btn,\n.day-pill,\n.time-pill,\n",
      ".expand-btn,\n/* .day-pill, */\n.time-pill,\n",
    );
    expect(missingGlassPressSelectors(mutated, GLASS_PRESS_TARGETS)).toEqual([
      missingSelector("glass host position: relative", ".day-pill", ".day-pill"),
    ]);
  });

  it("fails when .subnav a::before survives only as a multi-line comment", () => {
    const mutated = replaceOnce(css, ".subnav a::before,\n", "/* .subnav a::before,\n*/\n");
    expect(missingGlassPressSelectors(mutated, GLASS_PRESS_TARGETS)).toEqual([
      missingSelector("ripple ::before layer", ".subnav a::before", ".subnav a"),
    ]);
  });

  it("fails when .day-pill is present only as .sheet .day-pill", () => {
    const mutated = replaceOnce(css, "\n.day-pill,\n", "\n.sheet .day-pill,\n");
    expect(missingGlassPressSelectors(mutated, GLASS_PRESS_TARGETS)).toEqual([
      missingSelector("glass host position: relative", ".day-pill", ".day-pill"),
    ]);
  });

  it("fails when .fab is present only as .card .fab", () => {
    const mutated = replaceOnce(css, "\n.fab,\n.fab-item,\n", "\n.card .fab,\n.fab-item,\n");
    expect(missingGlassPressSelectors(mutated, GLASS_PRESS_TARGETS)).toEqual([
      missingSelector("glass host position: relative", ".fab", ".fab"),
    ]);
  });

  const droppedFab: Array<{ block: string; from: string; to: string; required: string[] }> = [
    {
      block: "reduce-effects backdrop-filter: none",
      from: ".reduce-effects .subnav a,\n.reduce-effects .fab,\n.reduce-effects .fab-item,\n",
      to: ".reduce-effects .subnav a,\n.reduce-effects .fab-item,\n",
      required: [".reduce-effects .fab"],
    },
    {
      block: "glass host position: relative",
      from: ".time-pill,\n.fab,\n.fab-item,\n",
      to: ".time-pill,\n.fab-item,\n",
      required: [".fab"],
    },
    {
      block: "ripple ::before layer",
      from: ".time-pill::before,\n.fab::before,\n.fab-item::before,\n",
      to: ".time-pill::before,\n.fab-item::before,\n",
      required: [".fab::before"],
    },
    {
      block: "is-rippling ::before animation",
      from: ".time-pill.is-rippling::before,\n.fab.is-rippling::before,\n.fab-item.is-rippling::before,\n",
      to: ".time-pill.is-rippling::before,\n.fab-item.is-rippling::before,\n",
      required: [".fab.is-rippling::before"],
    },
    {
      block: "reduced-motion transform: none",
      from: "  .fab:active,\n  .fab.is-pressing,\n",
      to: "",
      required: [".fab:active", ".fab.is-pressing"],
    },
    {
      block: "press scale(var(--glass-press-scale))",
      from: ".fab:active, .fab.is-pressing,\n",
      to: "",
      required: [".fab:active", ".fab.is-pressing"],
    },
  ];

  for (const drop of droppedFab) {
    it(`fails when .fab is dropped from ${drop.block}`, () => {
      const mutated = replaceOnce(css, drop.from, drop.to);
      expect(missingGlassPressSelectors(mutated, GLASS_PRESS_TARGETS)).toEqual(
        drop.required.map((required) => missingSelector(drop.block, required, ".fab")),
      );
    });
  }

  it("fails when a new target has no CSS", () => {
    const target = ".not-a-control";
    expect(missingGlassPressSelectors(css, [...GLASS_PRESS_TARGETS, target])).toEqual([
      missingSelector("reduce-effects backdrop-filter: none", `.reduce-effects ${target}`, target),
      missingSelector("glass host position: relative", target, target),
      missingSelector("ripple ::before layer", `${target}::before`, target),
      missingSelector("is-rippling ::before animation", `${target}.is-rippling::before`, target),
      missingSelector("reduced-motion transform: none", `${target}:active`, target),
      missingSelector("reduced-motion transform: none", `${target}.is-pressing`, target),
      missingSelector("press scale(var(--glass-press-scale))", `${target}:active`, target),
      missingSelector("press scale(var(--glass-press-scale))", `${target}.is-pressing`, target),
    ]);
  });

  it("fails on the pre-#38 styles.css that omitted .subnav a", () => {
    const oldCss = execFileSync("git", ["show", `${PRE_SUBNAV_STYLES}:src/styles.css`], { encoding: "utf8" });
    const target = ".subnav a";
    expect(missingGlassPressSelectors(oldCss, GLASS_PRESS_TARGETS)).toEqual([
      missingSelector("reduce-effects backdrop-filter: none", `.reduce-effects ${target}`, target),
      missingSelector("glass host position: relative", target, target),
      missingSelector("ripple ::before layer", `${target}::before`, target),
      missingSelector("is-rippling ::before animation", `${target}.is-rippling::before`, target),
      missingSelector("reduced-motion transform: none", `${target}:active`, target),
      missingSelector("reduced-motion transform: none", `${target}.is-pressing`, target),
      missingSelector("press scale(var(--glass-press-scale))", `${target}:active`, target),
      missingSelector("press scale(var(--glass-press-scale))", `${target}.is-pressing`, target),
    ]);
  });
});

type CssRule = { selectors: string[]; body: string };

type SelectorPrefix = {
  text: string;
  stem: string;
};

type GlassBlock = {
  name: string;
  bodyIncludes: string;
  anchor: string;
  union: boolean;
  prefixes: readonly SelectorPrefix[];
  required: (target: string) => string[];
};

const GLASS_PRESS_BLOCKS: GlassBlock[] = [
  {
    name: "reduce-effects backdrop-filter: none",
    bodyIncludes: "backdrop-filter: none",
    anchor: ".reduce-effects .btn",
    union: false,
    prefixes: [],
    required: (target) => [`.reduce-effects ${target}`],
  },
  {
    name: "glass host position: relative",
    bodyIncludes: "position: relative",
    anchor: ".btn",
    union: false,
    prefixes: [],
    required: (target) => [target],
  },
  {
    name: "ripple ::before layer",
    bodyIncludes: "var(--ripple-x, 50%)",
    anchor: ".btn::before",
    union: false,
    prefixes: [],
    required: (target) => [`${target}::before`],
  },
  {
    name: "is-rippling ::before animation",
    bodyIncludes: "animation: glass-ripple",
    anchor: ".btn.is-rippling::before",
    union: false,
    prefixes: [],
    required: (target) => [`${target}.is-rippling::before`],
  },
  {
    name: "reduced-motion transform: none",
    bodyIncludes: "transform: none",
    anchor: ".btn.is-pressing",
    union: false,
    prefixes: [],
    required: (target) => [`${target}:active`, `${target}.is-pressing`],
  },
  {
    name: "press scale(var(--glass-press-scale))",
    bodyIncludes: "scale(var(--glass-press-scale))",
    anchor: ".btn.is-pressing",
    union: true,
    // Theme open is authored as `.toggle .theme-open` beside the toggle.
    prefixes: [{ text: ".toggle ", stem: ".theme-open" }],
    required: (target) => [`${target}:active`, `${target}.is-pressing`],
  },
];

function missingSelector(blockName: string, required: string, target: string): string {
  return `Add "${required}" to the "${blockName}" block in src/styles.css. GLASS_PRESS_TARGETS includes "${target}".`;
}

function missingGlassPressSelectors(css: string, targets: readonly string[]): string[] {
  const rules = cssRules(css);
  const missing: string[] = [];
  for (const block of GLASS_PRESS_BLOCKS) {
    const selectors = selectorsForBlock(rules, block);
    if (selectors.length === 0) {
      missing.push(
        `src/styles.css is missing the "${block.name}" block. Add every GLASS_PRESS_TARGETS selector there.`,
      );
      continue;
    }
    for (const target of targets) {
      for (const required of block.required(target)) {
        if (!hasSelector(selectors, required, block.prefixes)) {
          missing.push(missingSelector(block.name, required, target));
        }
      }
    }
  }
  return missing;
}

function cssRules(css: string): CssRule[] {
  const cleaned = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const rules: CssRule[] = [];
  const re = /([^{]+)\{([^{}]*)\}/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(cleaned))) {
    rules.push({
      selectors: match[1]
        .split(",")
        .map((part) => part.replace(/^[}\s]+/, "").replace(/\s+/g, " ").trim())
        .filter((part) => part.length > 0 && !part.startsWith("@") && !part.includes("{")),
      body: match[2],
    });
  }
  return rules;
}

function hasSelector(selectors: string[], required: string, prefixes: readonly SelectorPrefix[]): boolean {
  return selectors.some((selector) => {
    if (selector === required) return true;
    return prefixes.some((prefix) => required.startsWith(prefix.stem) && selector === `${prefix.text}${required}`);
  });
}

function selectorsForBlock(rules: CssRule[], block: GlassBlock): string[] {
  return rules
    .filter((rule) => {
      if (!bodyHas(rule.body, block.bodyIncludes)) return false;
      if (block.union) return true;
      return hasSelector(rule.selectors, block.anchor, block.prefixes);
    })
    .flatMap((rule) => rule.selectors);
}

function bodyHas(body: string, needle: string): boolean {
  return body.replace(/\s+/g, "").includes(needle.replace(/\s+/g, ""));
}

function replaceOnce(css: string, from: string, to: string): string {
  const at = css.indexOf(from);
  if (at < 0 || css.indexOf(from, at + from.length) !== -1) {
    throw new Error(`expected one occurrence of ${JSON.stringify(from)}`);
  }
  return `${css.slice(0, at)}${to}${css.slice(at + from.length)}`;
}
