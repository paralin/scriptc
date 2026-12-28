import { expect, test } from "vitest";
import { libraryArchiveFeatures } from "../../compiler/src/backend/library-pack.js";
import {
  LIBRARY_LANGUAGE_UNITS,
  libraryLanguageUnits,
} from "../../compiler/src/backend/native/library-language-units.js";
import { LIBRARY_LANGUAGE_SOURCES } from "../library-matrix.mjs";
import { createRuntimePackMatrix } from "../runtime-pack-matrix.mjs";

test("the library packs hold every language unit an archive can select", () => {
  expect([...LIBRARY_LANGUAGE_SOURCES].sort()).toEqual(
    Object.values(LIBRARY_LANGUAGE_UNITS).sort(),
  );
  const pack = createRuntimePackMatrix({
    target: { object_format: "wasm" },
    compileFlags: [],
    systemLibraries: [],
  });
  const packed = pack.flavors["library-release"].runtime_units.map(
    (unit: { source: string }) => unit.source,
  );
  for (const source of Object.values(LIBRARY_LANGUAGE_UNITS)) expect(packed).toContain(source);
});

test("an archive selects the language units its program calls", () => {
  const languageUnits = libraryLanguageUnits({ genBind: true, dynArrayIter: true });
  expect(languageUnits).toEqual(["dynArrayIter", "genBind"]);
  const features = libraryArchiveFeatures({ cPath: "a.ll", outPath: "a.a", languageUnits });
  expect(features).toMatchObject({ genBind: true, dynArrayIter: true });
  expect(features.dynCollections).toBeUndefined();
});
