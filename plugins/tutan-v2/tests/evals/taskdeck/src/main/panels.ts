// Hosts the panels: the built-in Tasks and Output panels, and any panel the user puts in ~/.taskdeck/panels.
import fs from "node:fs";
import path from "node:path";

export type Place = "left" | "bottom" | "right";

export interface Panel {
  id: string;
  title: string;
  place: Place;
  script: string;
  builtin: boolean;
}

const BUILTINS: Panel[] = [
  { id: "tasks", title: "Tasks", place: "left", script: "panels/tasks.js", builtin: true },
  { id: "output", title: "Output", place: "bottom", script: "panels/output.js", builtin: true },
];

export class PanelHost {
  private readonly panels = new Map<string, Panel>();

  loadBuiltins(): void {
    for (const panel of BUILTINS) this.panels.set(panel.id, panel);
  }

  loadUserPanels(folder: string): void {
    if (!fs.existsSync(folder)) return;
    for (const file of fs.readdirSync(folder).filter((name) => name.endsWith(".js"))) {
      const id = path.basename(file, ".js");
      if (this.panels.has(id)) {
        console.warn(`${id} is a built-in panel, so ${file} is ignored`);
        continue;
      }
      this.panels.set(id, { id, title: id, place: "right", script: path.join(folder, file), builtin: false });
    }
  }

  list(): Panel[] {
    return [...this.panels.values()];
  }
}
