// A class with a getter, whose value reaches untyped code only through the
// prototype of an instance: its static table is made with the prototype, and
// reads, writes and replaced methods through either one behave as in Node.
class Meter {
  private total = 0;
  get reading(): number {
    return this.total;
  }
  add(n: number): number {
    this.total += n;
    return this.total;
  }
  static zero(): string {
    return "zero";
  }
  static get unit(): string {
    return "m";
  }
}

class Trip extends Meter {
  override get reading(): number {
    return super.reading * 2;
  }
  legs(): number {
    return 3;
  }
  static start(): string {
    return "start";
  }
}

/** Untouched has a getter that the untyped reads can name, and no more. */
class Untouched {
  private value = 1;
  get reading(): number {
    return this.value;
  }
  bump(): number {
    return ++this.value;
  }
}

function read(target: any, key: string): any {
  return target[key];
}

function put(target: any, key: string, value: unknown): void {
  target[key] = value;
}

const store: Record<string, unknown> = {};
put(store, "a", 1);

const untouched = new Untouched();
console.log(untouched.bump(), untouched.reading, read(store, "a"), read(store, "reading"));

const trip = new Trip();
console.log(trip.add(2), trip.legs(), trip.reading);
console.log(read(trip, "reading"), typeof read(trip, "add"));

const proto = Object.getPrototypeOf(trip);
const made = read(proto, "constructor");
console.log(made.name, made.prototype === proto);
console.log(typeof read(made, "start"), read(made, "start")(), read(made, "zero")());
console.log(read(made, "unit"), Object.getOwnPropertyNames(made).includes("start"));

const parent = Object.getPrototypeOf(made);
console.log(parent.name, parent.prototype === Object.getPrototypeOf(proto));
console.log(Object.hasOwn(parent, "zero"), Object.hasOwn(made, "zero"), read(parent, "unit"));

// A property added to the class value stays when the prototype is asked again.
put(made, "note", "kept");
read(new Trip(), "reading");
console.log(read(read(Object.getPrototypeOf(new Trip()), "constructor"), "note"));

// Methods replaced on the prototypes are the ones that run.
put(proto, "legs", () => 40);
console.log(trip.legs(), new Trip().legs());
Object.defineProperty(Object.getPrototypeOf(proto), "add", { value: () => 50 });
console.log(trip.add(1), new Meter().add(1));

put(untouched, "bump", () => 70);
console.log(untouched.bump(), new Untouched().bump());
