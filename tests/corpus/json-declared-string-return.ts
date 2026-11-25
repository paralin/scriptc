// A declared string result of JSON.stringify on a container root keeps its
// type: no hook in this program can omit the root, so the function's
// signature and the interface field it fills keep one layout, and the
// callee's writes reach the caller's record.
type JsonValue = null | boolean | number | string | JsonValue[] | { [k: string]: JsonValue };

interface Rec {
  waiting: string;
  drawn: string;
  rows: string;
}

function toJson(n: number): JsonValue {
  return { n, list: [n, n + 1], tag: n > 1 ? "big" : null };
}

function render(drawn: string, n: number): string {
  const text = JSON.stringify(toJson(n));
  return text;
}

function renderRows(rows: number[][]): string {
  return JSON.stringify(rows);
}

function prepare(rec: Rec): void {
  rec.waiting = "no hero";
}

function step(rec: Rec, n: number): void {
  prepare(rec);
  rec.drawn = render(rec.drawn, n);
  rec.rows = renderRows([[n], [n, n]]);
}

const recs: Rec[] = [];
for (let i = 0; i < 3; i++) recs.push({ waiting: "", drawn: "", rows: "" });
recs.forEach((rec, i) => step(rec, i));
for (const rec of recs) console.log(rec.waiting, rec.drawn, rec.rows, typeof rec.drawn);
const annotated: string = JSON.stringify(toJson(4));
console.log(annotated.length, annotated);
