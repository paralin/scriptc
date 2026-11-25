import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import { compile, deserializeModule, validateModule } from "../src/index.js";
import { type IrModule } from "../src/ir/ir.js";

async function lower(source: string): Promise<IrModule> {
  const dir = await mkdtemp(join(tmpdir(), "scriptc-json-declared-"));
  try {
    const entry = join(dir, "main.ts"),
      output = join(dir, "main.ir.json");
    await writeFile(entry, source);
    const result = await compile(entry, { outDir: dir, outPath: output, outputKind: "ir" });
    if (!result.ok)
      throw new Error(result.diagnostics.map((item) => `${item.code}: ${item.message}`).join("\n"));
    const module = deserializeModule(await readFile(output, "utf8"));
    expect(validateModule(module)).toEqual([]);
    return module;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

const program = `
type JsonValue = null | boolean | number | string | JsonValue[] | { [k: string]: JsonValue };
interface Rec { waiting: string; drawn: string }
function toJson(n: number): JsonValue { return { n }; }
function render(drawn: string, n: number): string {
  const text = JSON.stringify(toJson(n));
  return text;
}
function prepare(rec: Rec): void { rec.waiting = "no hero"; }
function step(rec: Rec, n: number): void {
  prepare(rec);
  rec.drawn = render(rec.drawn, n);
}
const rec: Rec = { waiting: "", drawn: "" };
step(rec, 1);
`;

const recLayouts = (module: IrModule) =>
  module.records.filter((shape) =>
    ["waiting", "drawn"].every((name) => shape.fields.some((field) => field.name === name)),
  );

test("a container root no hook can omit keeps a declared string result", async () => {
  const module = await lower(program);
  const render = module.functions.find((fn) => fn.name === "render")!;
  expect(render.returnType).toEqual({ kind: "string" });
  expect(render.params.map((param) => param.type)).toEqual([{ kind: "string" }, { kind: "f64" }]);
  expect(recLayouts(module)).toHaveLength(1);
  expect(module.functions.filter((fn) => fn.name.startsWith("%rec.width"))).toEqual([]);
});

test("a program that names a root hook keeps the optional result", async () => {
  // An object literal narrowed to a record can carry a hook that omits the
  // root, so the result keeps its undefined arm.
  const module = await lower(
    `${program}
function narrow(value: { name: string }): { name: string } { return value; }
const omitted = { name: "x", toJSON(): undefined { return undefined; } };
console.log(typeof JSON.stringify(narrow(omitted)));
`,
  );
  const render = module.functions.find((fn) => fn.name === "render")!;
  expect(render.returnType.kind).toBe("union");
});

test("the hook name as data names no hook", async () => {
  const module = await lower(
    `${program}
const reserved = new Set(["constructor", "toJSON"]);
console.log(reserved.has("toJSON"));
`,
  );
  const render = module.functions.find((fn) => fn.name === "render")!;
  expect(render.returnType).toEqual({ kind: "string" });
  expect(recLayouts(module)).toHaveLength(1);
});
