import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { compileLibrary } from "../src/index.js";

// An optional call of an interface method that returns nothing goes through the
// checked-dynamic call, whose class-typed arguments used to register a method
// table for Node islands. A library has no island, and that registration made it
// refuse the program.
test("a library passes a class instance through an optional call", async () => {
  const dir = mkdtempSync("/tmp/scriptc-library-optional-call-");
  try {
    const entry = join(dir, "entry.ts");
    writeFileSync(
      entry,
      `
class Player {
  readonly slot: number;
  constructor(slot: number) { this.slot = slot; }
  label(): string { return \`player \${this.slot}\`; }
}
class Captain extends Player {
  label(): string { return \`captain \${this.slot}\`; }
}
interface Board { pin(player: Player): void }
class Pins implements Board {
  text = "";
  repeats = 0;
  last: Player | undefined = undefined;
  pin(player: Player): void {
    if (this.last === player) this.repeats++;
    this.last = player;
    this.text = player.label();
  }
}
const pins = new Pins();
const held: { board?: Board } = { board: pins };
const empty: { board?: Board } = {};
const captain: Player = new Captain(4);
export function result(): number {
  held.board?.pin(new Player(12));
  const plain = pins.text.length;
  held.board?.pin(captain);
  held.board?.pin(captain);
  empty.board?.pin(captain);
  return plain * 100 + (pins.text === "captain 4" ? 1 : 0) + pins.repeats * 10;
}
`,
    );
    const profilePath = join(dir, "profile.json");
    writeFileSync(
      profilePath,
      JSON.stringify({
        profile_format: 1,
        name: "optional-call",
        entry: "entry.ts",
        emission: "llvm",
        abi: {
          prefix: "oc_",
          init_symbol: "oc_init",
          sink_register_symbol: "oc_sink",
          collect_symbol: "oc_collect",
        },
        exports: [{ export: "result", symbol: "oc_result", params: [], returns: "f64" }],
      }),
    );
    const result = await compileLibrary({ profilePath, outDir: join(dir, "out") });
    expect(result.ok, JSON.stringify(result.diagnostics)).toBe(true);
    if (!result.ok || process.env["SCRIPTC_PORTABLE_ONLY"] === "1") return;

    const host = join(dir, "host.c"),
      binary = join(dir, "host");
    writeFileSync(
      host,
      '#include <stdio.h>\nextern void oc_init(void); extern double oc_result(void);\nint main(void) { oc_init(); printf("%.0f\\n", oc_result()); }\n',
    );
    execFileSync("clang", [host, result.archivePath, "-lm", "-o", binary]);
    const actual = execFileSync(binary, { encoding: "utf8" });
    const expected = execFileSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `import { result } from ${JSON.stringify(entry)}; console.log(result());`,
      ],
      { encoding: "utf8" },
    );
    expect(actual).toBe(expected);
    expect(actual).toBe("911\n");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
