import { lines } from "../../../lib";

// Expected answers for input/03/example.txt, checked by `--example`.
export const example = { part1: 4, part2: undefined };

class House {
  private visited: boolean;

  constructor() {
    this.visited = false;
  }

  public visit() {
    this.visited = true;
  }

  public isVisited(): boolean {
    return this.visited;
  }
}

class Grid {
  static readonly MOVES: { [key: string]: { x: number; y: number } } = {
    "^": { x: 0, y: -1 },
    v: { x: 0, y: 1 },
    "<": { x: -1, y: 0 },
    ">": { x: 1, y: 0 },
  };

  private houses: Record<number,Record<number,House>> = {};
  private location = { x: 0, y: 0 };

  constructor() {
    this.houses = [];
    this.getHouse(this.location).visit(); // Mark the starting house as visited
  }

  private getHouse(location: { x: number; y: number }): House {
    const { x, y } = location;
    if (!this.houses[y]) {
      this.houses[y] = {};
    }
    if (!this.houses[y][x]) {
      this.houses[y][x] = new House();
    }
    return this.houses[y][x];
  }

  public move(direction: string) {
    const move = Grid.MOVES[direction];
    if (!move) {
      throw new Error(`Invalid direction: ${direction}`);
    }
    this.location.x += move.x;
    this.location.y += move.y;
    const house = this.getHouse(this.location);
    house.visit();
  }

  public getVisitedHousesCount(): number {
    let count = 0;
    for (const house of Object.values(this.houses).flatMap((row) => Object.values(row))) {
      if (house && house.isVisited()) {
        count++;
      }
    }
    return count;
  }

  public getVisitedHouses(): Set<string> {
    const visitedHouses = new Set<string>();
    for (const [y, row] of Object.entries(this.houses)) {
      for (const [x, house] of Object.entries(row)) {
        if (house && house.isVisited()) {
          visitedHouses.add(`${x},${y}`);
        }
      }
    }
    return visitedHouses;
  }
}

export function part1(input: string) {
  const items = input.split("");

  
  const grid = new Grid();
  for (const item of items) {
    grid.move(item);
  }

  return grid.getVisitedHousesCount();
}

export function part2(input: string) {
  const items = input.split("");

  const santaGrid = new Grid();
  const roboGrid = new Grid();

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if(item == undefined) continue;
    if (i % 2 === 0) {
      santaGrid.move(item);
    } else {
      roboGrid.move(item);
    }
  }

  const visitedHouses = new Set<string>();
  for (const house of santaGrid.getVisitedHouses()) {
    visitedHouses.add(house);
  }
  for (const house of roboGrid.getVisitedHouses()) {
    visitedHouses.add(house);
  }

  return visitedHouses.size;
}
