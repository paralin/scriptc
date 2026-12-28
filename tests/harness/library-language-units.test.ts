// @requires-wasi-runtime-pack: needs @scriptc/runtime-wasm32-wasi/runtime-pack.json.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { WASI } from "node:wasi";
import { afterEach, expect, test } from "vitest";
import { compileLibrary } from "@scriptc/compiler";

/* An executable links a runtime unit for each part of the language its program
 * calls. A library's program calls the same entry points, and a unit that the
 * archive leaves out fails the link with an undefined symbol. */
const wasmPack = join(import.meta.dirname, "../../packages/runtime-wasm32-wasi/runtime-pack.json");
const ready = existsSync(wasmPack) && spawnSync("zig", ["version"]).status === 0;
const oldTarget = process.env["SCRIPTC_TARGET"];
afterEach(() => {
  if (oldTarget === undefined) delete process.env["SCRIPTC_TARGET"];
  else process.env["SCRIPTC_TARGET"] = oldTarget;
});

const programs = {
  "for-of over an untyped array": `
function total(values: any): number {
  let sum = 0;
  for (const value of values) sum += value as number;
  return sum;
}
const held: any = JSON.parse("[1, 2, 39]");
export function result(): number { return total(held); }
`,
  "a generator that destructures its parameter": `
interface Span { from: number; to: number }
function* count({ from, to }: Span): Generator<number, void, undefined> {
  for (let at = from; at < to; at++) yield at;
}
export function result(): number {
  let sum = 0;
  for (const at of count({ from: 20, to: 22 })) sum += at;
  return sum + 1;
}
`,
  "an untyped value's extensibility": `
const open: any = JSON.parse("{}");
const closed: any = Object.freeze(JSON.parse("{}"));
export function result(): number {
  return (Object.isExtensible(open) ? 40 : 0) + (Object.isSealed(closed) ? 2 : 0);
}
`,
};

test.skipIf(!ready).for(Object.entries(programs))("a WASI library links %s", async ([, source]) => {
  const directory = await mkdtemp("/tmp/scriptc-library-language-");
  try {
    process.env["SCRIPTC_TARGET"] = "wasm32-wasi";
    const entry = join(directory, "entry.ts");
    const profilePath = join(directory, "profile.json");
    await writeFile(entry, source);
    await writeFile(
      profilePath,
      JSON.stringify({
        profile_format: 1,
        name: "language-units",
        entry,
        emission: "llvm",
        optimization: "dev",
        abi: { prefix: "app_", init_symbol: "app_init", sink_register_symbol: "app_sink" },
        exports: [{ export: "result", symbol: "app_result", params: [], returns: "f64" }],
      }),
    );
    const built = await compileLibrary({ profilePath, outDir: directory });
    if (!built.ok) throw new Error(JSON.stringify(built.diagnostics));
    const wasi = new WASI({ version: "preview1" });
    const { instance } = await WebAssembly.instantiate(await readFile(built.archivePath), {
      ...(wasi.getImportObject() as WebAssembly.Imports),
      scriptc: {
        panic() {
          throw new Error("unexpected panic");
        },
      },
    });
    wasi.initialize(instance);
    (instance.exports["app_init"] as () => void)();
    expect((instance.exports["app_result"] as () => number)()).toBe(42);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
