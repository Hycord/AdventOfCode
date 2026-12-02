import { lines } from "../../../lib";

// Expected answers for input/02/example.txt, checked by `--example`.
export const example = { part1: 11, part2: undefined };

const moves = "roygbv".split("");
const indexes = moves.map((color, index) => ({ color, index: index+1 }));

function getIndex(color: string) {
  const index = indexes.find(i => i.color === color);
  if (!index) {
    throw new Error(`Invalid color: ${color}`);
  }
  return index.index;
}


function distance(a: string, b: string) {

  const indexA = getIndex(a);
  const indexB = getIndex(b);

  if (indexA === -1 || indexB === -1) {
    throw new Error(`Invalid color: ${a} or ${b}`);
  }

  if(indexA === indexB) return moves.length;

  if(indexA > indexB) return moves.length+(indexB - indexA);
  return Math.abs(indexB - indexA);
}

export function part1(input: string) {
  const instructions = input.split("").filter(f => f !== undefined);
  let totalDistance = 0;
  let currentColor = "r";
  
  for (const instruction of instructions) {
    const nextColor = instruction;
    const instructionDistance = distance(currentColor, nextColor);
    totalDistance += instructionDistance;
    console.log(`Moving from ${currentColor} to ${nextColor}: distance = ${instructionDistance}, totalDistance = ${totalDistance}`);
    currentColor = nextColor;
  }

  return totalDistance;
}

function pickFurthestColor(currentColor: string, instructionCounts: Record<string, number>) {
  let furthestColor = currentColor;
  let maxDistance = -1;

  for (const color of Object.keys(instructionCounts)) {
    const dist = distance(currentColor, color);
    if (dist > maxDistance) {
      maxDistance = dist;
      furthestColor = color;
    }
  }

  return furthestColor;
}


export function part2(input: string) {
  const instructionCounts: Record<string, number> = {};

  const instructions = input.split("").filter(f => f !== undefined);
  for (const instruction of instructions) {
    if (!instructionCounts[instruction]) {
      instructionCounts[instruction] = 0;
    }
    instructionCounts[instruction]++;
  }

  let totalDistance = 0;
  let currentColor = "r";

  while (Object.keys(instructionCounts).length > 0) {
    const nextColor = pickFurthestColor(currentColor, instructionCounts);
    const instructionDistance = distance(currentColor, nextColor);
    totalDistance += instructionDistance;
    console.log(`Moving from ${currentColor} to ${nextColor}: distance = ${instructionDistance}, totalDistance = ${totalDistance}`);
    currentColor = nextColor;

    // Decrement the count for the next color
    instructionCounts[nextColor]!--;
    if (instructionCounts[nextColor] === 0) {
      delete instructionCounts[nextColor];
    }
  }

  return totalDistance;
  
}
