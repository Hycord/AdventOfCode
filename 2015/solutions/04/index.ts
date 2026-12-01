import { lines } from "../../../lib";
import {MD5} from "bun"

// Expected answers for input/04/example.txt, checked by `--example`.
export const example = { part1: 609043, part2: undefined };


export function part1(input: string) {

  
  for(let i = 0; ; i++) {
    if(i % 100000 === 0) {
      console.log(i);
    }
    const hash = MD5.hash(input + i, "hex");
    if(hash.startsWith("00000")) {
      return i;
    }
  }
 
}

export function part2(input: string) {
  for(let i = 0; ; i++) {
    if(i % 100000 === 0) {
      console.log(i);
    }
    const hash = MD5.hash(input + i, "hex");
    if(hash.startsWith("000000")) {
      return i;
    }
  }
}
