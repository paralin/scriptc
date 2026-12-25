/** The id of a custom section, the only kind that opens with a name. */
const CUSTOM = 0;
/** The magic number and version every module opens with. */
const HEADER_BYTES = 8;

/** The unsigned LEB128 integer at `at`, and the offset after it. */
function readU32(module: Uint8Array, at: number): { value: number; next: number } {
  let value = 0;
  let scale = 1;
  for (let next = at; next < module.length && next < at + 5; next++) {
    const byte = module[next]!;
    value += (byte & 0x7f) * scale;
    if (byte < 0x80) return { value, next: next + 1 };
    scale *= 128;
  }
  throw new Error("malformed WebAssembly section");
}

/** `module` without its DWARF: every custom section named `.debug_*`. Its
 * other sections are kept byte for byte, the function names included. */
export function withoutWasmDebugSections(module: Uint8Array): Uint8Array {
  // Find the byte ranges to keep.
  const kept: Uint8Array[] = [module.subarray(0, HEADER_BYTES)];
  let size = HEADER_BYTES;
  for (let start = HEADER_BYTES; start < module.length; ) {
    const length = readU32(module, start + 1);
    const end = length.next + length.value;
    if (end > module.length) throw new Error("malformed WebAssembly section");
    let debug = false;
    if (module[start] === CUSTOM) {
      const name = readU32(module, length.next);
      const text = module.subarray(name.next, name.next + name.value);
      debug = Buffer.from(text).toString("utf8").startsWith(".debug_");
    }
    if (!debug) {
      kept.push(module.subarray(start, end));
      size += end - start;
    }
    start = end;
  }

  // Join them.
  const out = new Uint8Array(size);
  let at = 0;
  for (const part of kept) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}
