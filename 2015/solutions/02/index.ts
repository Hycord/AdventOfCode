import { lines } from "../../../lib";

// Expected answers for input/02/example.txt, checked by `--example`.
export const example = { part1: undefined, part2: undefined };

class Gift {
  private readonly x: number;
  private readonly y: number;
  private readonly z: number;

  constructor(x: number, y: number, z: number) {
    this.x = x;
    this.y = y;
    this.z = z;
  }

  public getX() {
    return this.x;
  }

  public getY() {
    return this.y;
  }

  public getZ() {
    return this.z;
  }

  static fromString(input: string) {
    const regexp = /^(\d+)x(\d+)x(\d+)$/;

    if(!regexp.test(input)) {
      throw new Error(`Invalid prism dimensions: ${input}`);
    }

    const [x, y, z] = input.split("x").map(Number);
    return new Gift(x!, y!, z!); // Safe to force due to the regexp above
  }

  public getSurfaceArea() {
    return 2 * (this.x * this.y + this.y * this.z + this.z * this.x);
  }

  public getSmallestSideArea() {
    const sideAreas = [this.x * this.y, this.y * this.z, this.z * this.x];
    return Math.min(...sideAreas);
  }

  public getRequiredWrappingPaper() {
    return this.getSurfaceArea() + this.getSmallestSideArea();
  }

  public getSmallestPerimeter() {
    const sidePerimeters = [2 * (this.x + this.y), 2 * (this.y + this.z), 2 * (this.z + this.x)];
    return Math.min(...sidePerimeters);
  }

  public getVolume() {
    return this.x * this.y * this.z;
  }

  public getRequiredRibbon() {
    return this.getSmallestPerimeter() + this.getVolume();
  }
}

export function part1(input: string) {
  const rows = lines(input);
  const gifts = rows.map(Gift.fromString);

  const wrappingPaperNeeded = gifts.map(gift => gift.getRequiredWrappingPaper());

  const totalWrappingPaperNeeded = wrappingPaperNeeded.reduce((acc, curr) => acc + curr, 0);
  
  return totalWrappingPaperNeeded;
}

export function part2(input: string) {
  const rows = lines(input);
  const gifts = rows.map(Gift.fromString);

  const ribbonNeeded = gifts.map(gift => gift.getRequiredRibbon());

  const totalRibbonNeeded = ribbonNeeded.reduce((acc, curr) => acc + curr, 0);

  return totalRibbonNeeded;
}
