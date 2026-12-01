import { lines } from "../../../lib";

// Expected answers for input/01/example.txt, checked by `--example`.
export const example = { part1: undefined, part2: undefined };


// An opening parenthesis, `(`, means he should go up one floor, and a closing parenthesis, `)`, means he should go down one floor.

const DIRECTIONS: Record<string, number> = {
  "(": 1,
  ")": -1,
};


export function part1(input: string) {
  const instructions = input.split("").map((char) => DIRECTIONS[char]).filter(c => c != undefined);

  return instructions.reduce((acc, dir) => acc + dir, 0);
}

export function part2(input: string) {
  const instructions = input.split("").map((char) => DIRECTIONS[char]).filter(c => c != undefined);

  let currentFloor = 0;
  for (let i = 0; i < instructions.length; i++) {
    const dir = instructions[i];
    if(dir === undefined) {
      continue; // Skip any undefined instructions
    }
    currentFloor += dir;
    if (currentFloor < 0) {
      return i + 1; // Return the position (1-indexed) where he enters the basement
    }
  }

  return -1; // If he never enters the basement
}
