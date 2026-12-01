#!/usr/bin/env bun
/**
 * Advent of Code runner.
 *
 *   bun runner.ts [year] [day] [part] [flags]
 *
 *   year       2015 or later. Defaults to this year in December, last year otherwise (or AOC_YEAR).
 *   day        1-25. Defaults to today's puzzle during December.
 *   part       1 or 2. Defaults to both.
 *
 *   e.g. bun runner.ts 3 -e   |   bun runner.ts 2025 3 2 -s
 *
 *   -e, --example   run against input/DD/example.txt (checks `example` answers if the solution exports them)
 *   -s, --submit    submit the answer (needs a part; skips answers already known right/wrong)
 *   -p, --prompt    re-download the prompt (e.g. to get part 2 text)
 *   -o, --open      open the puzzle page in the browser
 *
 * Layout, inside a folder per year (YYYY/), DD = zero-padded day:
 *   solutions/DD/index.ts   your code: export part1(input) / part2(input)
 *   input/DD/input.txt      your puzzle input (downloaded once, then cached)
 *   input/DD/example.txt    the first example block from the prompt (edit freely)
 *   prompts/DD/prompt.md    puzzle text as markdown (refreshed when part 1 is solved)
 *   output/DD/partN.txt     last answer + timing for each part
 *   output/DD/answers.json  submission history: correct answer, wrong guesses, too high/low bounds
 *
 * Needs AOC_SESSION in .env (the `session` cookie from adventofcode.com). Bun loads .env itself.
 */
import { existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

const HERE = import.meta.dir;
const BASE = "https://adventofcode.com";
// AoC asks automated tools to identify themselves. Set AOC_USER_AGENT in .env to add your contact.
const USER_AGENT = process.env.AOC_USER_AGENT ?? "personal aoc runner (bun)";

// ---------- args ----------

const args = Bun.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("-")));
const has = (...names: string[]) => names.some((n) => flags.has(n));
const positional = args.filter((a) => !a.startsWith("-")).map(Number);
// A leading number of 2015+ is a year, so `bun runner.ts 3` and `bun runner.ts 2025 3` both work.
const YEAR = positional[0]! >= 2015 ? positional.shift()! : Number(process.env.AOC_YEAR ?? defaultYear());

const useExample = has("-e", "--example");
const submit = has("-s", "--submit");
const refreshPrompt = has("-p", "--prompt");
const openPage = has("-o", "--open");

const day = positional[0] ?? defaultDay();
const onlyPart = positional[1] as 1 | 2 | undefined;

if (!Number.isInteger(YEAR) || YEAR < 2015) die(`year must be 2015 or later, got ${YEAR}`);
if (!Number.isInteger(day) || day < 1 || day > 25) die(`day must be 1-25, got ${positional[0]}`);
if (onlyPart !== undefined && onlyPart !== 1 && onlyPart !== 2) die(`part must be 1 or 2, got ${onlyPart}`);
if (submit && !onlyPart) die("--submit needs a part: bun runner.ts [year] <day> <1|2> --submit");
if (submit && useExample) die("refusing to submit an example answer");

const DD = String(day).padStart(2, "0");
const ROOT = join(HERE, String(YEAR));
const paths = {
  solution: join(ROOT, "solutions", DD, "index.ts"),
  input: join(ROOT, "input", DD, "input.txt"),
  example: join(ROOT, "input", DD, "example.txt"),
  prompt: join(ROOT, "prompts", DD, "prompt.md"),
  output: (part: number) => join(ROOT, "output", DD, `part${part}.txt`),
  answers: join(ROOT, "output", DD, "answers.json"),
};
const puzzleUrl = `${BASE}/${YEAR}/day/${day}`;

// ---------- main ----------

await scaffold();
if (openPage) Bun.spawn(["open", puzzleUrl]);
await ensurePrompt(refreshPrompt);

const inputPath = useExample ? paths.example : paths.input;
if (!useExample) await ensureInput();
const rawInput = existsSync(inputPath) ? await Bun.file(inputPath).text() : "";
if (!rawInput.trim()) die(`${rel(inputPath)} is empty${useExample ? " — paste the example in there" : ""}`);
const input = rawInput.replace(/\n+$/, "");

const solution: Solution = await import(paths.solution);
const parts = onlyPart ? [onlyPart] : ([1, 2] as const);

console.log(`\n🎄 ${YEAR} day ${day}${useExample ? " (example)" : ""}\n`);

for (const part of parts) {
  const fn = part === 1 ? solution.part1 : solution.part2;
  if (!fn) continue;

  const start = Bun.nanoseconds();
  const result = await fn(input, { example: useExample });
  const ms = (Bun.nanoseconds() - start) / 1e6;

  if (result === undefined || result === null) {
    console.log(`  part ${part}: (no answer yet)  ${fmtMs(ms)}`);
    continue;
  }
  const answer = String(result);
  const note = useExample ? checkExample(solution, part, answer) : knownStatus(await loadAnswers(), part, answer);
  console.log(`  part ${part}: \x1b[1m${answer}\x1b[0m  ${fmtMs(ms)}${note ? `  ${note}` : ""}`);

  if (!useExample) await write(paths.output(part), `${answer}\n# ${fmtMs(ms)} at ${new Date().toISOString()}\n`);
  if (submit) await submitAnswer(part, answer);
}
console.log();

// ---------- solution template ----------

type Ctx = { example: boolean };
type Answer = string | number | bigint | void | null | undefined;
type Solution = {
  part1?: (input: string, ctx: Ctx) => Answer | Promise<Answer>;
  part2?: (input: string, ctx: Ctx) => Answer | Promise<Answer>;
  /** expected answers for example.txt, checked with --example */
  example?: { part1?: string | number | bigint; part2?: string | number | bigint };
};

async function scaffold() {
  for (const p of [paths.solution, paths.input, paths.prompt, paths.output(1)]) mkdirSync(dirname(p), { recursive: true });
  if (existsSync(paths.solution) && (await Bun.file(paths.solution).size) > 0) return;
  await write(
    paths.solution,
    `import { lines } from "../../../lib";

// Expected answers for input/${DD}/example.txt, checked by \`--example\`.
export const example = { part1: undefined, part2: undefined };

export function part1(input: string) {
  const rows = lines(input);
  return undefined;
}

export function part2(input: string) {
  return undefined;
}
`,
  );
  console.log(`created ${rel(paths.solution)}`);
}

// ---------- adventofcode.com ----------

/** Fetch from adventofcode.com. Puzzle pages work logged out (part 1 only); input and submitting need AOC_SESSION. */
async function aoc(path: string, init: RequestInit = {}, needsSession = true) {
  const session = process.env.AOC_SESSION;
  if (!session && needsSession) die("AOC_SESSION is not set. Put your adventofcode.com session cookie in .env:\n  AOC_SESSION=53616c74...");
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { ...(session && { cookie: `session=${session}` }), "user-agent": USER_AGENT, ...init.headers },
  });
  if (res.status === 404) die(`${BASE}${path} isn't available yet (${unlockIn()})`);
  if (res.status === 400 || res.status === 500) die(`adventofcode.com said ${res.status} — your AOC_SESSION has probably expired`);
  if (!res.ok) die(`adventofcode.com said ${res.status} for ${path}`);
  return res.text();
}

async function ensureInput() {
  if (existsSync(paths.input) && (await Bun.file(paths.input).size) > 0) return;
  await write(paths.input, await aoc(`/${YEAR}/day/${day}/input`));
  console.log(`downloaded ${rel(paths.input)}`);
}

async function ensurePrompt(force: boolean) {
  const have = existsSync(paths.prompt) ? await Bun.file(paths.prompt).text() : "";
  // Part 2's text only appears once part 1 is solved, so refetch if we know part 1 is done but don't have it.
  const missingPart2 = have && !have.includes("--- Part Two ---") && (await loadAnswers()).part1?.correct;
  if (have && !force && !missingPart2) return;

  let html: string;
  try {
    html = await aoc(`/${YEAR}/day/${day}`, {}, false);
  } catch (e) {
    if (force) throw e;
    return console.log(`couldn't download the prompt (${(e as Error).message}) — carrying on`);
  }
  const articles = [...html.matchAll(/<article[^>]*>([\s\S]*?)<\/article>/g)].map((m) => m[1]!);
  if (!articles.length) return;
  await write(paths.prompt, `<!-- ${puzzleUrl} -->\n\n${articles.map(htmlToMarkdown).join("\n\n")}\n`);
  console.log(`${have ? "updated" : "downloaded"} ${rel(paths.prompt)}`);

  // Seed example.txt with the first code block after "for example" (usually the right one),
  // falling back to the first code block anywhere.
  if (!existsSync(paths.example) || !(await Bun.file(paths.example).text()).trim()) {
    const text = articles[0]!;
    const codeBlock = /<pre><code>([\s\S]*?)<\/code><\/pre>/;
    const at = text.search(/for example/i);
    const block = (at >= 0 && text.slice(at).match(codeBlock)) || text.match(codeBlock);
    if (block) {
      await write(paths.example, decode(block[1]!.replace(/<[^>]+>/g, "")));
      console.log(`guessed ${rel(paths.example)} from the prompt — check it`);
    }
  }
}

async function submitAnswer(part: 1 | 2, answer: string) {
  const answers = await loadAnswers();
  const rec = (answers[`part${part}`] ??= { wrong: [] });

  const known = knownStatus(answers, part, answer);
  if (rec.correct) return console.log(`  not submitting: part ${part} is already solved (${rec.correct})`);
  if (known) return console.log(`  not submitting: ${known}`);

  const html = await aoc(`/${YEAR}/day/${day}/answer`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ level: String(part), answer }),
  });
  const text = decode(html.match(/<article>([\s\S]*?)<\/article>/)?.[1]?.replace(/<[^>]+>/g, "") ?? html).trim();

  if (/that's the right answer/i.test(text)) {
    rec.correct = answer;
    console.log(`  \x1b[32m⭐ correct!\x1b[0m`);
    await saveAnswers(answers);
    if (part === 1) await ensurePrompt(true); // pull in part 2
  } else if (/not the right answer/i.test(text)) {
    const hint = /too high/i.test(text) ? "high" : /too low/i.test(text) ? "low" : undefined;
    rec.wrong.push({ answer, hint });
    console.log(`  \x1b[31m✗ wrong${hint ? ` (too ${hint})` : ""}\x1b[0m`);
    await saveAnswers(answers);
    const wait = text.match(/please wait (.+?) before/i)?.[1];
    if (wait) console.log(`  wait ${wait} before trying again`);
  } else if (/answer too recently/i.test(text)) {
    console.log(`  ⏳ rate limited: ${text.match(/you have (.+?) left/i)?.[1] ?? "wait a bit"} left`);
  } else if (/don't seem to be solving the right level/i.test(text)) {
    console.log(`  part ${part} looks solved already (or locked) — run with --prompt to refresh`);
  } else {
    console.log(`  unexpected response:\n${text}`);
  }
}

// ---------- answer bookkeeping ----------

type PartRecord = { correct?: string; wrong: { answer: string; hint?: "high" | "low" }[] };
type Answers = { part1?: PartRecord; part2?: PartRecord };

async function loadAnswers(): Promise<Answers> {
  return existsSync(paths.answers) ? Bun.file(paths.answers).json() : {};
}
async function saveAnswers(a: Answers) {
  await write(paths.answers, JSON.stringify(a, null, 2) + "\n");
}

/** Says what we already know about this answer, without asking the server. */
function knownStatus(answers: Answers, part: number, answer: string): string | undefined {
  const rec = answers[`part${part}` as keyof Answers];
  if (!rec) return;
  if (rec.correct !== undefined) return rec.correct === answer ? "\x1b[32m✓ correct\x1b[0m" : `\x1b[31m✗ correct answer is ${rec.correct}\x1b[0m`;
  if (rec.wrong.some((w) => w.answer === answer)) return "\x1b[31m✗ already submitted, was wrong\x1b[0m";
  if (!/^-?\d+$/.test(answer)) return;
  // Use the tightest bounds: the biggest "too low" and the smallest "too high".
  const n = BigInt(answer);
  let low: bigint | undefined, high: bigint | undefined;
  for (const w of rec.wrong) {
    if (!/^-?\d+$/.test(w.answer)) continue;
    const v = BigInt(w.answer);
    if (w.hint === "low" && (low === undefined || v > low)) low = v;
    if (w.hint === "high" && (high === undefined || v < high)) high = v;
  }
  const range = `answer is ${low !== undefined ? `> ${low}` : ""}${low !== undefined && high !== undefined ? " and " : ""}${high !== undefined ? `< ${high}` : ""}`;
  if (low !== undefined && n <= low) return `\x1b[31m✗ too low (${range})\x1b[0m`;
  if (high !== undefined && n >= high) return `\x1b[31m✗ too high (${range})\x1b[0m`;
}

function checkExample(sol: Solution, part: number, answer: string): string {
  const expected = sol.example?.[`part${part}` as "part1" | "part2"];
  if (expected === undefined) return "";
  return String(expected) === answer ? "\x1b[32m✓ matches example\x1b[0m" : `\x1b[31m✗ expected ${expected}\x1b[0m`;
}

// ---------- helpers ----------

// Puzzles unlock at midnight US Eastern (UTC-5 in December).
function nowEst() {
  return new Date(Date.now() - 5 * 3600_000);
}

function defaultYear(): number {
  const est = nowEst();
  return est.getUTCMonth() === 11 ? est.getUTCFullYear() : est.getUTCFullYear() - 1;
}

function defaultDay(): number {
  const est = nowEst();
  if (est.getUTCFullYear() === YEAR && est.getUTCMonth() === 11) return Math.min(est.getUTCDate(), 25);
  die("no day given — usage: bun runner.ts [year] <day> [part] [-e] [-s] [-p] [-o]");
}

function unlockIn(): string {
  const unlock = Date.UTC(YEAR, 11, day, 5);
  const ms = unlock - Date.now();
  if (ms <= 0) return "check the day number";
  const h = Math.floor(ms / 3600_000), m = Math.floor((ms % 3600_000) / 60_000);
  return `unlocks in ${h ? `${h}h ` : ""}${m}m`;
}

function htmlToMarkdown(html: string): string {
  return decode(
    html
      .replace(/<h2[^>]*>(.*?)<\/h2>/g, "## $1\n\n")
      .replace(/<pre><code>([\s\S]*?)<\/code><\/pre>/g, (_, c) => "```\n" + c.replace(/<[^>]+>/g, "").replace(/\n$/, "") + "\n```\n\n")
      .replace(/<code><em>(.*?)<\/em><\/code>|<em><code>(.*?)<\/code><\/em>/g, (_, a, b) => `**\`${a ?? b}\`**`)
      .replace(/<code>(.*?)<\/code>/g, "`$1`")
      .replace(/<em class="star">(.*?)<\/em>/g, "**$1**")
      .replace(/<em>(.*?)<\/em>/g, "**$1**")
      .replace(/<a href="([^"]*)"[^>]*>(.*?)<\/a>/g, (_, href, t) => `[${t}](${href.startsWith("/") ? BASE + href : href})`)
      .replace(/<li>/g, "- ")
      .replace(/<\/li>/g, "\n")
      .replace(/<\/?(ul|ol)>/g, "\n")
      .replace(/<\/p>/g, "\n\n")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function decode(s: string): string {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, "&");
}

async function write(path: string, content: string) {
  mkdirSync(dirname(path), { recursive: true });
  await Bun.write(path, content);
}

function fmtMs(ms: number): string {
  const s = ms < 1 ? `${(ms * 1000).toFixed(0)}µs` : ms < 1000 ? `${ms.toFixed(1)}ms` : `${(ms / 1000).toFixed(2)}s`;
  return `\x1b[2m${s}\x1b[0m`;
}

function rel(p: string) {
  return p.replace(HERE + "/", "");
}

function die(msg: string): never {
  console.error(`\x1b[31m${msg}\x1b[0m`);
  process.exit(1);
}
