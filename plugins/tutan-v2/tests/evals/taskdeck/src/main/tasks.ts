// Runs the npm scripts of the open folder, keeps their output, and says when either changes.
import { ChildProcess, spawn } from "node:child_process";
import { EventEmitter } from "node:events";
import fs from "node:fs";
import path from "node:path";

export interface TaskSnapshot {
  folder: string | null;
  scripts: string[];
  running: string[];
  output: string[];
}

export class TaskRunner extends EventEmitter {
  folder: string | null = null;
  outputLines = 500;
  private readonly running = new Map<string, ChildProcess>();
  private output: string[] = [];

  open(folder: string): void {
    this.stopAll();
    this.folder = folder;
    this.output = [];
    this.emit("changed");
  }

  scripts(): string[] {
    if (!this.folder) return [];
    const manifest = JSON.parse(fs.readFileSync(path.join(this.folder, "package.json"), "utf8"));
    return Object.keys(manifest.scripts ?? {});
  }

  start(name: string): void {
    if (!this.folder || this.running.has(name)) return;
    const child = spawn("npm", ["run", name], { cwd: this.folder, shell: true });
    this.running.set(name, child);
    const append = (chunk: Buffer) => this.append(`[${name}] ${chunk.toString()}`);
    child.stdout?.on("data", append);
    child.stderr?.on("data", append);
    child.on("exit", (code) => {
      this.running.delete(name);
      this.append(`[${name}] exited with code ${code}`);
    });
    this.emit("changed");
  }

  stop(name: string): void {
    this.running.get(name)?.kill();
  }

  stopAll(): void {
    for (const child of this.running.values()) child.kill();
    this.running.clear();
  }

  clearOutput(): void {
    this.output = [];
    this.emit("changed");
  }

  snapshot(): TaskSnapshot {
    return {
      folder: this.folder,
      scripts: this.scripts(),
      running: [...this.running.keys()],
      output: this.output,
    };
  }

  private append(text: string): void {
    this.output.push(...text.split(/\r?\n/).filter((line) => line.length > 0));
    if (this.output.length > this.outputLines) this.output = this.output.slice(-this.outputLines);
    this.emit("changed");
  }
}
