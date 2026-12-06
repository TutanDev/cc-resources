// The built-in Output panel: shows what the running scripts print, newest line last.
import type { TaskSnapshot } from "../../main/tasks";
import type { PanelApi } from "../api";

export function render(root: HTMLElement, api: PanelApi): void {
  const pre = document.createElement("pre");
  root.append(pre);
  const draw = (snapshot: TaskSnapshot) => {
    pre.textContent = snapshot.output.join("\n");
    pre.scrollTop = pre.scrollHeight;
  };
  void api.snapshot().then(draw);
  api.onChanged(draw);
}
