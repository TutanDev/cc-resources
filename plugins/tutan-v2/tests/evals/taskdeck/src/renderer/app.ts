// Lays out the window: places each panel in its column, and draws the status bar.
import type { Panel } from "../main/panels";
import type { TaskSnapshot } from "../main/tasks";
import type { BuiltinPanelApi, PanelApi } from "./api";

const bridge = window.taskdeck;
const theme = new URLSearchParams(location.search).get("theme") ?? "dark";
document.body.classList.add(`theme-${theme}`);

const userApi: PanelApi = {
  execute: bridge.execute,
  snapshot: bridge.snapshot,
  onChanged: bridge.onChanged,
};

const builtinApi: BuiltinPanelApi = { ...userApi, startTask: bridge.startTask };

async function mount(panel: Panel): Promise<void> {
  const root = document.createElement("div");
  root.className = "panel";
  root.dataset.panel = panel.id;
  document.getElementById(panel.place)!.append(root);
  const module = await import(panel.builtin ? `./${panel.script}` : `file://${panel.script}`);
  module.render(root, panel.builtin ? builtinApi : userApi);
}

function drawStatus(snapshot: TaskSnapshot): void {
  const status = document.getElementById("status")!;
  const folder = snapshot.folder ?? "No folder open";
  status.textContent = `${folder}  ·  ${snapshot.running.length} running`;
}

async function start(): Promise<void> {
  for (const panel of await bridge.panels()) await mount(panel);
  bridge.onPanelToggle((id) => {
    document.querySelector<HTMLElement>(`[data-panel="${id}"]`)?.classList.toggle("hidden");
  });
  drawStatus(await bridge.snapshot());
  bridge.onChanged(drawStatus);
}

void start();
