// Array#join over bigint elements prints each element's decimal String()
// text: 64-bit IDs, negatives, zero and values past one limb. Holes and
// nullish union arms join empty, and the separator defaults to ",".
const ids: bigint[] = [1n, 76561198029304414n];
console.log(ids.join(","));
console.log(ids.join());
console.log([-12n, 0n, 2n ** 130n].join(" "));

const keys = new Map<bigint, number>([
  [2n, 0],
  [3n, 1],
]).keys();
console.log([...keys].join(" "));

const empty: bigint[] = [];
console.log(`[${empty.join(",")}]`);

const sparse: bigint[] = [5n];
sparse[3] = 7n;
console.log(sparse.join("-"));

const optional: (bigint | undefined)[] = [4n, undefined, -9n];
console.log(optional.join("|"));
const mixed: (bigint | number | string | null)[] = [10n, 1.5, "x", null, -1n];
console.log(mixed.join(";"));
