// @vitest-environment node
// Every Server Action is a public endpoint: anyone who knows its id can call it, page or no page.
// middleware.ts only guards /admin *pages*. So every action must check the login itself, as its very
// first step (ADR 0009), except the few that are public on purpose (listed below, with the reason).
// The files are parsed with the TypeScript compiler, so formatting or semicolons don't matter.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const srcDir = fileURLToPath(new URL("..", import.meta.url));

/** Public on purpose. Adding a file here needs a reason. */
const PUBLIC_ACTION_FILES: Record<string, string> = {
  "app/actions/submit-lead.ts": "the lead form on the public site (validated + rate limited)",
  "app/admin/login/actions.ts": "logging in (rate limited)",
  "app/admin/login/setup-actions.ts": "first-run setup, only while no admin password exists",
};

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "node_modules" ? [] : sourceFiles(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

const isUseServer = (s: ts.Statement) =>
  ts.isExpressionStatement(s) && ts.isStringLiteral(s.expression) && s.expression.text === "use server";

/** True when the block's first statement is `await requireAdmin()`. */
function startsWithRequireAdmin(body: ts.Block | undefined): boolean {
  const first = body?.statements[0];
  if (!first || !ts.isExpressionStatement(first) || !ts.isAwaitExpression(first.expression)) return false;
  const call = first.expression.expression;
  return ts.isCallExpression(call) && ts.isIdentifier(call.expression) && call.expression.text === "requireAdmin";
}

const isExported = (node: ts.Node) =>
  ts.canHaveModifiers(node) && (ts.getModifiers(node) ?? []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword);

/** Problems in one file: actions that don't check the login first, or exports this test can't check. */
function problems(file: string, source: string): string[] {
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const fileLevel = sf.statements.some(isUseServer);
  const found: string[] = [];

  // Inline "use server" inside a function (e.g. in a page) is also an action.
  const visit = (node: ts.Node) => {
    if ((ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node) || ts.isArrowFunction(node)) && node.body && ts.isBlock(node.body)) {
      const inline = node.body.statements.some(isUseServer);
      if (inline) {
        const rest = ts.factory.createBlock(node.body.statements.filter((s) => !isUseServer(s)));
        if (!startsWithRequireAdmin(rest)) found.push(`inline "use server" at line ${sf.getLineAndCharacterOfPosition(node.getStart()).line + 1}`);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  if (!fileLevel) return found;

  for (const s of sf.statements) {
    if (ts.isFunctionDeclaration(s) && isExported(s)) {
      if (!startsWithRequireAdmin(s.body)) found.push(s.name?.text ?? "default export");
    } else if (ts.isVariableStatement(s) && isExported(s)) {
      for (const d of s.declarationList.declarations) {
        const init = d.initializer;
        const body = init && (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) && ts.isBlock(init.body) ? init.body : undefined;
        if (!startsWithRequireAdmin(body)) found.push(d.name.getText());
      }
    } else if (ts.isExportDeclaration(s) || ts.isExportAssignment(s)) {
      found.push(`"${s.getText().slice(0, 40)}" (write actions as \`export async function\`)`);
    }
  }
  return found;
}

describe("Server Actions check the login first", () => {
  const files = sourceFiles(srcDir).filter((f) => /["']use server["']/.test(readFileSync(f, "utf8")));

  it("finds the action files, including the public ones", () => {
    const rel = files.map((f) => relative(srcDir, f));
    expect(rel.length).toBeGreaterThanOrEqual(8);
    for (const p of Object.keys(PUBLIC_ACTION_FILES)) expect(rel).toContain(p);
  });

  for (const file of files) {
    const rel = relative(srcDir, file);
    if (rel in PUBLIC_ACTION_FILES) continue;
    it(rel, () => {
      expect(problems(rel, readFileSync(file, "utf8"))).toEqual([]);
    });
  }

  it("catches actions that skip the check, however they're written", () => {
    const bad = `"use server";
      export async function a(fd: FormData): Promise<{\n ok: boolean }> { await requireAdmin(); return { ok: true } }
      export async function b() { doSomething(); await requireAdmin() }
      export const c = async () => { await db.delete(x) };
      export { d };`;
    expect(problems("x.ts", bad)).toEqual(["b", "c", '"export { d };" (write actions as `export async function`)']);
    const inline = `export default function Page() { async function go() { "use server"; await db.x() } return null }`;
    expect(problems("page.tsx", inline)).toHaveLength(1);
  });
});
