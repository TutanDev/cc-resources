// Reads the user's settings from ~/.taskdeck/settings.json when Taskdeck starts, and writes them back when it quits.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export type Theme = "light" | "dark";

export interface Settings {
  theme: Theme;
  outputLines: number;
  lastFolder?: string;
}

const DEFAULTS: Settings = { theme: "dark", outputLines: 500 };

export const settingsPath = path.join(os.homedir(), ".taskdeck", "settings.json");

export function loadSettings(): Settings {
  try {
    return { ...DEFAULTS, ...JSON.parse(fs.readFileSync(settingsPath, "utf8")) };
  } catch (error) {
    console.warn("Could not read settings, using the defaults:", error);
    return { ...DEFAULTS };
  }
}

export function saveSettings(settings: Settings): void {
  fs.mkdirSync(path.dirname(settingsPath), { recursive: true });
  fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2));
}
