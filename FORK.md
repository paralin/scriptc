# paralin/scriptc

This fork builds scriptc from upstream `vercel-labs/scriptc` with fixes that
have not been released upstream yet. Modlock downloads its compiler from this
fork's GitHub releases until upstream ships the fixes.

## Branches

- `main` is upstream `main` with the fork's fixes, this file and
  `.github/workflows/fork-release.yml` on top, as a linear history. To follow
  upstream, rebase `main` onto upstream `main`. Releases are tagged on `main`.
- Each fix also lives on its own branch based on upstream `main`, ready to send
  upstream as a pull request.

## Patches

| Branch                              | Fixes                                                  | Upstream |
| ----------------------------------- | ------------------------------------------------------ | -------- |
| `object-assign-element`             | `Object.assign` into an array element compiles         | open     |
| `map-union-has-delete`              | `has` and `delete` on a union of Maps compile          | open     |
| `tuple-element-compound-assignment` | Compound assignment to a tuple element compiles        | open     |
| `wasm-malloc`                       | wasm32-wasi programs link dlmalloc as `malloc`         | not sent |
| `json-finish-fit`                   | A finished JSON string gives back its unused buffer    | not sent |
| `logical-typeof-guards`             | Typeof guards narrow short-circuit operands            | not sent |
| `optional-chain-checker-arms`       | Optional chains preserve stable and changing receiver arms    | not sent |
| `wasi-library-sync-generators`      | WASI libraries accept synchronous generators           | not sent |
| `unknown-field-presence`            | An unknown-valued field keeps its undefined payload    | not sent |
| `discriminated-record-exact-arm`    | Empty oneof payloads retain their discriminator tags   | not sent |
| `guarded-char-unit-locals`         | Guarded optional characters keep code-unit comparisons | not sent |
| `native-frontend-build-receipt`    | Native frontend checks keep complete build receipts off stdout | not sent |
| `linked-source-json`               | JSON preserves retained fields and restores source-free static writers | not sent |
| `library-checked-runtime`          | Libraries keep the checked text codec unit                 | not sent |
| `optional-network-writer-chunks`   | Network writers normalize optional string and byte chunks | not sent |
| `checked-class-union-routes`       | JS union boundaries test subclasses stored through base arms | not sent |
| `array-join-bigint`                 | `join` prints bigint elements as their decimal text      | not sent |
| `socket-callback-order`             | Socket write and end evaluate the callback before validating the chunk; based on `optional-network-writer-chunks` | not sent |
| `recursive-array-identity`          | The identity census walks a self-containing array type once | not sent |
| `library-function-names`            | Release Wasm libraries keep their function names         | not sent |
| `late-static-tables`                | A class reached only through its prototype gets its static table with it | not sent |
| `divide-wasm-library`               | A WASI library is divided into partitions that compile in parallel, as an executable is | not sent |
| `wasm-array-search`                 | `indexOf` and `includes` find an object in a wasm32 array built in reused memory | not sent |
| `library-language-units`            | Libraries link the optional units for parts of the language, such as a `for...of` step over an untyped array (#23) | not sent |
| `nullish-assignment-empty-collection` | `const m = (s.m ??= new Map())` takes the slot's element types | not sent |
| `untyped-var-absent-read`           | A bare untyped `var` keeps the undefined of an absent element in TypeScript | not sent |
| `library-optional-call`             | A program without a Node island registers no method tables, so a library accepts an optional call that passes a class instance | not sent |
| `fix/owned-process-heap-20261125`   | Owned compiler builds collect under heap pressure and keep separate CLI budgets | fork only |

`main` stands on upstream commit `901d2ef364` of December 22, 2026. Its
`package.json` says 0.6.1, but upstream has not released 0.6.1: its release
run stopped because CI failed on that commit, and npm ends at 0.6.0. A fork
version that starts with 0.6.1 therefore names this commit and not an upstream
release.

Most fixes here have a test that fails under upstream's own compiler or
runtime at that commit. These are different:

- `wasm-malloc`, `divide-wasm-library`, `native-frontend-build-receipt` and
  `fix/owned-process-heap-20261125` change memory use, build time or build
  output.
- `checked-class-union-routes` has no test of its own.
- `wasm-array-search` repairs a wrong answer that depends on what the allocator
  returns. `contract-inline-array-fields` shows it once `wasm-malloc` is applied.

Three corpus programs of carried fixes pass there. `union-primitive-arm-members`
and `json-declared-string-return` guard the fork's own changes, and
`class-late-static-tables` checks behavior that its fix leaves alone. That fix
removes work, which `class-callbacks.test.ts` measures.

`linked-source-json` sends `JSON.stringify` of a record, array or union root
through the runtime walker, whose result is `string | undefined` because a
retained toJSON hook can omit the root. The result keeps the optional type
only in a program that names a toJSON member; elsewhere a function declared to
return `string` keeps that type and the interface storing it one layout (#22).

Upstream fixed generic class methods (#1), union checks on optional class
fields (#2), references across dynamic calls (#8), library adoption units
(`library-decl-adopt`), untyped `let` hole reads (`untyped-let-hole-read`),
calls on an inline `??=` assignment (`nullish-assignment-call`) and the JSON
runtime test's link (`json-test-context`) on its own, so the fork no longer
carries those parts. Two of those patches also did something upstream does
not, and those halves are carried above as
`nullish-assignment-empty-collection` and `untyped-var-absent-read`.

Drop a fix from `main` once upstream releases it. Read the patch first and
list each behavior it changes, and test each one with upstream's compiler: a
patch's own test program can pass there while another behavior is missing.

## Releases

A tag `v<upstream version>-paralin.<n>` on `main` runs `fork-release.yml`. It
stamps the tag's version into every package, builds the standalone compiler for
darwin-arm64, linux-x64-gnu, linux-arm64-gnu and win32-x64-msvc and the
wasm32-wasi runtime pack, and attaches them with `SHA256SUMS` to a prerelease.
Nothing is published to npm. The tag names the version in upstream's
`package.json`, so a release built on unreleased upstream `main` carries that
version and the upstream commits after it.
