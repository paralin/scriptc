// An untyped empty collection on the right of `??=` takes the slot's element
// types, so a binding, an argument and a call on the result all compile.
interface Runner {
  holds?: Map<string, number>;
  seen: Set<string> | null;
  list?: number[];
}

function hold(runner: Runner, name: string, now: number): number {
  const holds = (runner.holds ??= new Map());
  if (holds.has(name)) return holds.get(name)!;
  holds.set(name, now);
  return holds.size;
}

const runner: Runner = { seen: null };
console.log(hold(runner, "a", 5), hold(runner, "a", 9), hold(runner, "b", 1));
console.log(runner.holds?.size, runner.holds === (runner.holds ??= new Map()));

const seen = (runner.seen ??= new Set());
seen.add("x");
console.log(runner.seen?.has("x"), (runner.seen ??= new Set()).size);

const list = (runner.list ??= []);
list.push(1, 2);
console.log(runner.list?.length, runner.list === list);

function size(map: Map<string, number>): number {
  return map.size;
}
let local: Map<string, number> | undefined;
console.log(size((local ??= new Map())), local?.size);

// The setter runs once, and only for a missing collection.
class Store {
  writes = 0;
  #index: Map<string, number> | undefined;
  get index(): Map<string, number> | undefined {
    return this.#index;
  }
  set index(value: Map<string, number> | undefined) {
    this.writes++;
    this.#index = value;
  }
}
function fill(store: Store): number {
  const index = (store.index ??= new Map());
  index.set("k", 1);
  (store.index ??= new Map()).set("l", 2);
  return index.size;
}
const store = new Store();
console.log(fill(store), store.writes, store.index?.size);
