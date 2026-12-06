#!/usr/bin/env node
// Measures how often a request makes Claude load a plugin's skill before its first
// write. Each query runs in a fresh temporary folder, seeded when the query names a
// seed, with the skill's plugin from this repository loaded through --plugin-dir and
// the person's own settings and CLAUDE.md, as a real session would have them. A run
// stops at the skill, at the first Write or Edit, or after eight tool calls.
//
//   node scripts/trigger-rate.mjs <queries.json> [--model opus] [--runs 3] [--jobs 6]
//
// <queries.json> holds { "skill": "<plugin>:<name>", "queries": [{ "query", "should_trigger", "seed"? }] }.
// A seed is a folder path relative to the repository root.
import { spawn, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const at = args.indexOf(`--${name}`);
  return at === -1 ? fallback : args[at + 1];
};
const file = args.find((arg, i) => !arg.startsWith("--") && !args[i - 1]?.startsWith("--"));
if (!file) {
  console.error("Usage: node scripts/trigger-rate.mjs <queries.json> [--model opus] [--runs 3] [--jobs 6]");
  process.exit(2);
}
const model = option("model", "opus");
const runs = Number(option("runs", "3"));
const jobs = Number(option("jobs", "6"));
const { skill, queries } = JSON.parse(readFileSync(file, "utf8"));
const plugin = join(root, "plugins", skill.split(":")[0]);

// A Claude Code session that runs this script must not make the child take itself for a subagent.
const env = Object.fromEntries(
  Object.entries(process.env).filter(([key]) => key !== "CLAUDECODE" && !key.startsWith("CLAUDE_CODE_")),
);

const leftovers = [];

// Ends the child and every process it started: on Windows, kill() ends only the child.
function killTree(child) {
  if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  else child.kill();
}

function remove(folder) {
  try {
    rmSync(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    return true;
  } catch {
    return false;
  }
}

function once(query) {
  const work = mkdtempSync(join(tmpdir(), "trigger-"));
  if (query.seed) cpSync(join(root, query.seed), work, { recursive: true });
  const child = spawn(
    "claude",
    ["-p", query.query, "--model", model, "--plugin-dir", plugin,
      "--output-format", "stream-json", "--verbose", "--max-turns", "8"],
    { cwd: work, env, stdio: ["ignore", "pipe", "ignore"] },
  );
  return new Promise((done) => {
    let calls = 0;
    let loaded = null;
    let stopped = false;
    // Stops the run once; the folder goes only after the child exits, since it is the child's cwd.
    const stop = () => {
      if (stopped) return;
      stopped = true;
      clearTimeout(timer);
      lines.close();
      if (child.exitCode === null) killTree(child);
    };
    child.on("exit", () => {
      stop();
      if (!remove(work)) leftovers.push(work);
      done(loaded);
    });
    const timer = setTimeout(stop, 150_000);
    const lines = createInterface({ input: child.stdout });
    lines.on("line", (line) => {
      let event;
      try {
        event = JSON.parse(line);
      } catch {
        return;
      }
      if (event.type !== "assistant") return;
      for (const block of event.message.content ?? []) {
        if (block.type !== "tool_use") continue;
        calls += 1;
        if (block.name === "Skill" && block.input?.skill === skill) loaded = calls;
        if (loaded || block.name === "Write" || block.name === "Edit" || calls >= 8) {
          stop();
          return;
        }
      }
    });
  });
}

async function measure(query) {
  const results = [];
  for (let i = 0; i < runs; i += 1) results.push(await once(query));
  const hits = results.filter((result) => result !== null).length;
  const right = hits > runs / 2 === query.should_trigger;
  const shown = query.query.replace(/\s+/g, " ").slice(0, 70);
  console.log(`${right ? "OK " : "BAD"} ${hits}/${runs} want=${query.should_trigger} ${JSON.stringify(shown)} loaded at call ${JSON.stringify(results)}`);
  return right;
}

const pending = [...queries];
const outcomes = [];
await Promise.all(
  Array.from({ length: Math.min(jobs, pending.length) }, async () => {
    while (pending.length > 0) outcomes.push(await measure(pending.shift()));
  }),
);
const stuck = leftovers.filter((folder) => !remove(folder));
if (stuck.length > 0) console.log(`Could not remove ${stuck.length} temporary folders: ${stuck.join(", ")}`);
const right = outcomes.filter(Boolean).length;
console.log(`${right} of ${outcomes.length} queries right, ${skill}, ${model}, ${runs} runs each`);
process.exit(right === outcomes.length ? 0 : 1);
