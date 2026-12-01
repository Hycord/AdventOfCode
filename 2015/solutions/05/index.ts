import { lines } from "../../../lib";

// Expected answers for input/05/example.txt, checked by `--example`.
export const example = { part1: undefined, part2: undefined };



function determineOutcome1(input: string) {
  const vowels = input.split("").map(char => ["a","e","i","o","u"].includes(char));
  const doubles = input.split("").map((char, index, arr) => index > 0 && char === arr[index - 1]);
  const forbidden = input.split("").map((char, index, arr) => index > 0 && ["ab", "cd", "pq", "xy"].includes(arr[index - 1] + char));

  const numberOfVowels = vowels.filter(Boolean).length;
  const hasDouble = doubles.some(Boolean);
  const hasForbidden = forbidden.some(Boolean);

  return {
    numberOfVowels,
    hasDouble,
    hasForbidden
  };
}


function determineOutcome2(input: string) {

  const letters = input.split("");
  const pairs = [];
  for (let i = 0; i < letters.length - 1; i++) {
    const a = letters[i];
    const b = letters[i + 1];
    if (a === undefined || b === undefined) {
      continue; // Skip if either letter is undefined
    }
    const pair = a + b;
    pairs.push({pair, index: i});
  }
  const dedupedPairs = Array.from(new Set(pairs));
  const filteredPairs = dedupedPairs.filter((item, index, arr) => {
    const firstIndex = arr.findIndex(i => i.pair === item.pair);
    return firstIndex !== index && Math.abs(firstIndex - index) > 1;
  });

  const hasPair = filteredPairs.length > 0;

  const hasRepeatWithOneBetween = letters.some((char, index, arr) => {
    if (index < 2) {
      return false; // Not enough letters to check for a repeat with one in between
    }
    return char === arr[index - 2];
  });

  return {
    hasPair,
    hasRepeatWithOneBetween
  };
  
}

export function part1(input: string) {
  const rows = lines(input);

  let niceCount = 0;
  for (const row of rows) {
    const outcome = determineOutcome1(row);
    if (outcome.numberOfVowels >= 3 && outcome.hasDouble && !outcome.hasForbidden) {
      niceCount++;
    }
  }

  return niceCount;
}

export function part2(input: string) {
  const rows = lines(input);

  let niceCount = 0;
  for (const row of rows) {
    const outcome = determineOutcome2(row);
    if (outcome.hasPair && outcome.hasRepeatWithOneBetween) {
      niceCount++;
    }
  }

  return niceCount;
}
