/* The optional runtime units that hold parts of the language: a for-of step,
 * a generator's parameters, a delete. Each has its own runtime feature, so an
 * executable links it only for a program that calls it. A library's program
 * calls the same entry points, so its archive must carry the unit or the link
 * fails on the symbol.
 *
 * A unit belongs here when a synchronous program can reach it and it needs
 * nothing that library mode refuses. Units for Node's own modules and for the
 * event loop don't belong. runtime-pack-common/library-matrix.mjs packs the
 * same units, and library-language-units.test.ts compares the two lists.
 */
import type { NativeLinkFeatures } from "../native-link-info-core.js";

export const LIBRARY_LANGUAGE_UNITS = {
  dynArrayIter: "scr_dyn_array_iter.c",
  dynCollections: "scr_dyn_collections.c",
  dynIntegrityQueries: "scr_dyn_integrity.c",
  functionOwnWrite: "scr_dyn_fn_own.c",
  genBind: "scr_gen_bind.c",
  genReceiver: "scr_gen_receiver.c",
  iteratorProto: "scr_js_iterator.c",
  recordSourceDelete: "scr_record_source_delete.c",
  recordViewFrozen: "scr_record_view_frozen.c",
  reflectProtoTarget: "scr_dyn_reflect_proto.c",
  typeOrigins: "scr_type_origin.c",
} as const satisfies Partial<Record<keyof NativeLinkFeatures, string>>;

export type LibraryLanguageUnit = keyof typeof LIBRARY_LANGUAGE_UNITS;

/** The language units a program with these runtime features calls. */
export function libraryLanguageUnits(
  features: Partial<Record<LibraryLanguageUnit, boolean>>,
): LibraryLanguageUnit[] {
  return (Object.keys(LIBRARY_LANGUAGE_UNITS) as LibraryLanguageUnit[]).filter(
    (unit) => features[unit] === true,
  );
}
