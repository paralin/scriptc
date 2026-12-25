import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import { linkNativeWasmLibrary } from "./library.js";
import type { NativeRuntimePack } from "../backend/runtime-pack-native.js";
import type { NativeToolchain } from "./toolchain.js";

// A shell script stands in for the linker, which Windows cannot run.
test.skipIf(process.platform === "win32")(
  "a Wasm library links every partition of its program, in order",
  () => {
    const directory = mkdtempSync(join(tmpdir(), "scriptc-library-link-"));
    try {
      // A linker that writes its arguments to its output, the last one.
      const linker = join(directory, "linker");
      writeFileSync(linker, '#!/bin/sh\nfor out; do :; done\necho "$@" > "$out"\n');
      chmodSync(linker, 0o755);

      const outputPath = join(directory, "library.wasm");
      linkNativeWasmLibrary({
        toolchain: {
          linker,
          linkerArgs: ["cc"],
          target: { linkerTargetTriple: "wasm32-wasi" },
        } as unknown as NativeToolchain,
        programObjects: ["program.o", "program.part1.o", "program.part2.o"],
        outputPath,
        runtime: {
          runtimeObjects: ["runtime.o"],
          archives: [],
          systemLibraries: [],
        } as unknown as NativeRuntimePack,
        // A release build also reads the linked module, which this linker does not write.
        optimization: "dev",
        exports: ["event"],
      });
      expect(readFileSync(outputPath, "utf8")).toContain(
        "program.o program.part1.o program.part2.o runtime.o",
      );
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  },
);
