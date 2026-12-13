// Boost X daily 20261212 — entry program (Node 22, standard library only).
//
// POSTS.json at the repository root names the X quote posts published
// for this round (one per play code, in play-code order). This program
// sanity-checks that list — address shape, one account, distinct ids —
// and copies it unchanged into the output folder the harness collects.
//
// Environment:
//   MAKEFUN_BOT_DIR    folder holding POSTS.json (default ".")
//   MAKEFUN_OUTPUT_DIR folder to receive POSTS.json (default "/output")

import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const sourcePath = join(botDir, "POSTS.json");

function refuse(reason: string): never {
  console.error(`POSTS.json refused: ${reason}`);
  process.exit(1);
}

let raw = "";
try {
  raw = readFileSync(sourcePath, "utf8");
} catch {
  refuse(`cannot read ${sourcePath}`);
}

let parsed: unknown;
try {
  parsed = JSON.parse(raw);
} catch {
  refuse("POSTS.json is not valid JSON");
}

const posts = (parsed as { posts?: unknown })?.posts;
if (!Array.isArray(posts)) refuse('"posts" must be an array');
if (posts.length < 1 || posts.length > 4)
  refuse(`expected 1 to 4 post addresses, found ${posts.length}`);

const shape = /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/([0-9]+)$/;
const handles = new Set<string>();
const ids = new Set<string>();
let previousId: bigint | null = null;

for (const entry of posts) {
  if (typeof entry !== "string") refuse("every address must be a string");
  const m = shape.exec(entry);
  if (!m) refuse(`not an X post address: ${entry}`);
  if (m[2].length < 10 || m[2].length > 19)
    refuse(`status id has an implausible length: ${entry}`);
  handles.add(m[1].toLowerCase());
  if (ids.has(m[2])) refuse(`status id listed twice: ${m[2]}`);
  ids.add(m[2]);
  // X ids grow with time, and the list is in play-code (posting) order,
  // so each later address must carry a larger id than the one before it.
  const numericId = BigInt(m[2]);
  if (previousId !== null && numericId <= previousId)
    refuse(`post addresses out of chronological order at: ${entry}`);
  previousId = numericId;
}

if (handles.size !== 1)
  refuse(`all posts must share one account, found ${[...handles].join(", ")}`);
if (handles.has("makefunai"))
  refuse("the posts must not come from make.fun's own account");

// An X status id is a snowflake: its high bits hold the creation time
// in milliseconds since the Twitter epoch. The round asks for the
// posts to be spaced out, so refuse a list whose neighbouring posts
// landed less than ten minutes apart.
const twitterEpochMs = 1288834974657n;
const postedAtMs = [...ids].map((id) => (BigInt(id) >> 22n) + twitterEpochMs);
for (let i = 1; i < postedAtMs.length; i++) {
  const gapMs = postedAtMs[i] - postedAtMs[i - 1];
  if (gapMs < 600_000n)
    refuse(`posts ${i} and ${i + 1} are only ${gapMs / 1000n}s apart, under 10 minutes`);
}

mkdirSync(outputDir, { recursive: true });
copyFileSync(sourcePath, join(outputDir, "POSTS.json"));
console.log(`wrote ${posts.length} post address(es) to ${join(outputDir, "POSTS.json")}`);
