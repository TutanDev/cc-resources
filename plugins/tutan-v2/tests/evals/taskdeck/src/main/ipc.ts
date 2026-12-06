// Connects the window to the main process: panels run commands and read the tasks, and the Tasks panel starts tasks.
import { BrowserWindow, ipcMain } from "electron";
import { CommandArgs, CommandRegistry } from "./commands";
import { PanelHost } from "./panels";
import { TaskRunner } from "./tasks";

export function registerIpc(
  commands: CommandRegistry,
  runner: TaskRunner,
  panels: PanelHost,
  getWindow: () => BrowserWindow | null,
): void {
  ipcMain.handle("command:execute", (_event, id: string, args: CommandArgs) => commands.execute(id, args));
  ipcMain.handle("tasks:snapshot", () => runner.snapshot());
  ipcMain.handle("panels:list", () => panels.list());

  // Starting from the Tasks panel skips the command, so a click starts the task at once.
  ipcMain.handle("tasks:start", (_event, name: string) => runner.start(name));

  runner.on("changed", () => getWindow()?.webContents.send("tasks:changed", runner.snapshot()));
}
