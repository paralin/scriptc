/* A type may contain an array of itself, as a JSON value does. The identity
 * census (ClassProtocols.carriesIdentity) walks unions and array elements, and
 * it has to enter each of them once: without that it recursed until the stack
 * ran out, at every site a JSON value flows through, and the census then
 * skipped the site. The test counts the elements the checker is asked for, so
 * it does not depend on the machine's speed or stack. */
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, vi } from "vitest";
import { CheckerFacade } from "../src/frontend/ts7/checker.js";
import { analyze } from "../src/index.js";

test("a JSON value's type is walked once where it flows into a structural view", () => {
  const directory = mkdtempSync(join(tmpdir(), "scriptc-recursive-array-identity-"));
  const elements = vi.spyOn(CheckerFacade.prototype, "getTypeArguments");
  try {
    const entry = join(directory, "main.ts");
    writeFileSync(
      entry,
      `type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
interface Named { name(): string }
class Player implements Named { name(): string { return "ana"; } }
function show(value: Json): string { return JSON.stringify(value); }
function greet(named: Named): string { return named.name(); }
const values: Json = [1, [2, "three"]];
console.log(show(values), greet(new Player()));
`,
    );
    const { coverage } = analyze(entry);
    expect(coverage.diagnostics).toEqual([]);
    expect(elements.mock.calls.length).toBeLessThan(1000);
  } finally {
    elements.mockRestore();
    rmSync(directory, { recursive: true, force: true });
  }
});
