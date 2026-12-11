// @vitest-environment node
// Every admin Server Action must check the login itself, as its very first step. middleware.ts guards
// /admin pages, but a Server Action can be called directly by anyone who knows its id (ADR 0009).
// This test reads each actions file and fails if an exported action doesn't start with requireAdmin().
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const panelDir = fileURLToPath(new URL(".", import.meta.url));

function serverActionFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return serverActionFiles(path);
    if (!/\.tsx?$/.test(name) || name.includes(".test.")) return [];
    return readFileSync(path, "utf8").trimStart().startsWith('"use server"') ? [path] : [];
  });
}

/** Exported async functions and the first statement of their body. */
function exportedActions(source: string): { name: string; firstStatement: string }[] {
  return [...source.matchAll(/export async function (\w+)\s*\(/g)].map((m) => {
    // Skip the parameter list (balanced parentheses), then the body starts at the "{" ending a line.
    let i = m.index! + m[0].length;
    for (let depth = 1; depth > 0; i++) depth += source[i] === "(" ? 1 : source[i] === ")" ? -1 : 0;
    const bodyStart = source.slice(i).search(/\{[ \t]*\n/);
    const body = source.slice(i + bodyStart + 1).trimStart();
    return { name: m[1]!, firstStatement: body.slice(0, body.indexOf(";") + 1) };
  });
}

describe("admin Server Actions", () => {
  const files = serverActionFiles(panelDir);

  it("finds the admin action files", () => {
    expect(files.length).toBeGreaterThanOrEqual(5);
  });

  for (const file of files) {
    const rel = file.slice(panelDir.length);
    it(`${rel}: every exported action checks the login first`, () => {
      const actions = exportedActions(readFileSync(file, "utf8"));
      expect(actions.length).toBeGreaterThan(0);
      for (const a of actions) expect(a.firstStatement, `${rel} → ${a.name}`).toBe("await requireAdmin();");
    });
  }
});
