// Gives the window's scripts the calls they may make to the main process.
import { contextBridge, ipcRenderer } from "electron";
import type { CommandArgs } from "./main/commands";
import type { Panel } from "./main/panels";
import type { TaskSnapshot } from "./main/tasks";

contextBridge.exposeInMainWorld("taskdeck", {
  execute: (id: string, args?: CommandArgs) => ipcRenderer.invoke("command:execute", id, args),
  snapshot: (): Promise<TaskSnapshot> => ipcRenderer.invoke("tasks:snapshot"),
  panels: (): Promise<Panel[]> => ipcRenderer.invoke("panels:list"),
  startTask: (name: string) => ipcRenderer.invoke("tasks:start", name),
  onChanged: (listener: (snapshot: TaskSnapshot) => void) =>
    ipcRenderer.on("tasks:changed", (_event, snapshot: TaskSnapshot) => listener(snapshot)),
  onPanelToggle: (listener: (id: string) => void) =>
    ipcRenderer.on("panel:toggle", (_event, id: string) => listener(id)),
});
