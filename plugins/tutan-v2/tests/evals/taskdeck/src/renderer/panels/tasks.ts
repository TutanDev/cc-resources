// The built-in Tasks panel: lists the open folder's npm scripts, with a button to run or stop each one.
import type { TaskSnapshot } from "../../main/tasks";
import type { BuiltinPanelApi } from "../api";

export function render(root: HTMLElement, api: BuiltinPanelApi): void {
  const draw = (snapshot: TaskSnapshot) => {
    if (!snapshot.folder) {
      root.textContent = "Open a folder to see its scripts.";
      return;
    }
    root.replaceChildren(
      ...snapshot.scripts.map((name) => {
        const running = snapshot.running.includes(name);
        const row = document.createElement("div");
        row.className = running ? "task running" : "task";

        const label = document.createElement("span");
        label.textContent = name;

        const button = document.createElement("button");
        button.textContent = running ? "Stop" : "Run";
        button.onclick = () => (running ? api.execute("task.stop", { name }) : api.startTask(name));

        row.append(label, button);
        return row;
      }),
    );
  };
  void api.snapshot().then(draw);
  api.onChanged(draw);
}
