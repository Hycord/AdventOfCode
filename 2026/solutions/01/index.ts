import { lines } from "../../../lib";

// Expected answers for input/01/example.txt, checked by `--example`.
export const example = { part1: 186276, part2: 193050 };

export function part1(input: string) {
  const rows = lines(input).map(Number);

  const items: Record<number, number> = {};

  for(const row of rows) {
    items[row] = (items[row] || 0) + 1;
  }

  const sorted = Object.entries(items).sort((a, b) => b[1] - a[1]);
  const top3 = sorted.slice(0, 3).map(([id, _]) => Number(id));
  
  return top3.reduce((acc, id) => acc * id, 1);
}

export function part2(input: string) {
  const rows = lines(input).map(Number);

  const items: Record<number, number> = {};

  for(const row of rows) {
    items[row] = (items[row] || 0) + 1;
  }

  const sorted = Object.entries(items).sort((a, b) => b[1] - a[1]);
  const worst3 = sorted.slice(-3).map(([id, _]) => Number(id));
  
  return worst3.reduce((acc, id) => acc * id, 1);
}
