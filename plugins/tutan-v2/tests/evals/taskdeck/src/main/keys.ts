// The keyboard shortcuts: each chord runs a command by id.
import { BrowserWindow, Input } from "electron";
import { CommandRegistry } from "./commands";

const KEYS: Record<string, string> = {
  "Ctrl+O": "folder.open",
  "Ctrl+R": "task.run",
  "Ctrl+.": "task.stop",
  "Ctrl+K": "output.clear",
};

function chordOf(input: Input): string {
  const parts: string[] = [];
  if (input.control || input.meta) parts.push("Ctrl");
  if (input.shift) parts.push("Shift");
  if (input.alt) parts.push("Alt");
  parts.push(input.key.length === 1 ? input.key.toUpperCase() : input.key);
  return parts.join("+");
}

export function bindKeys(window: BrowserWindow, commands: CommandRegistry): void {
  window.webContents.on("before-input-event", (event, input) => {
    if (input.type !== "keyDown") return;
    const id = KEYS[chordOf(input)];
    if (!id) return;
    event.preventDefault();
    void commands.execute(id);
  });
}
