import { expect, test } from "vitest";
import { withoutWasmDebugSections } from "./wasm-sections.js";

/** A custom section holding `name` and `size` bytes, 127 bytes at most. */
function custom(name: string, size: number): number[] {
  const text = [...Buffer.from(name)];
  return [0, 1 + text.length + size, text.length, ...text, ...Array<number>(size).fill(7)];
}

const HEADER = [0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00];
/** One function type without parameters or results. */
const TYPES = [1, 4, 1, 0x60, 0, 0];

test("only the DWARF sections are dropped", () => {
  const names = custom("name", 3);
  const module = [...HEADER, ...TYPES, ...custom(".debug_info", 90), ...names];
  const kept = withoutWasmDebugSections(new Uint8Array([...module, ...custom(".debug_line", 0)]));
  expect([...kept]).toEqual([...HEADER, ...TYPES, ...names]);
});

test("a section longer than the module is refused", () => {
  expect(() => withoutWasmDebugSections(new Uint8Array([...HEADER, 1, 9, 0]))).toThrow("malformed");
});
