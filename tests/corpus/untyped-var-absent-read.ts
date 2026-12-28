// A bare `var` with no type keeps the undefined of an element read past the
// end of a list or at a hole, as a bare `let` does.
const list: number[] = [1, 2];
const table: string[] = [];
table[2] = "c";

function kind(i: number): string {
  var b;
  b = list[i];
  return typeof b + " " + String(b);
}
function name(i: number): string {
  var w;
  w = table[i];
  if (w === undefined) return "none";
  return w.toUpperCase();
}
function pass(i: number): unknown {
  var b;
  b = list[i];
  return b;
}
console.log(kind(1), kind(5));
console.log(name(0), name(2), name(9));
console.log(pass(0), pass(7));
