// The calls a panel gets. The built-in panels get one more: starting a task directly.
import type { CommandArgs } from "../main/commands";
import type { Panel } from "../main/panels";
import type { TaskSnapshot } from "../main/tasks";

export interface PanelApi {
  execute(id: string, args?: CommandArgs): Promise<unknown>;
  snapshot(): Promise<TaskSnapshot>;
  onChanged(listener: (snapshot: TaskSnapshot) => void): void;
}

export interface BuiltinPanelApi extends PanelApi {
  startTask(name: string): Promise<void>;
}

export interface Bridge extends BuiltinPanelApi {
  panels(): Promise<Panel[]>;
  onPanelToggle(listener: (id: string) => void): void;
}

declare global {
  interface Window {
    taskdeck: Bridge;
  }
}
