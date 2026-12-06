// Registers Taskdeck's own commands: open a folder, run and stop a task, clear the output, and show or hide a panel.
import { BrowserWindow, dialog } from "electron";
import { CommandRegistry } from "./commands";
import { TaskRunner } from "./tasks";

export function registerBuiltinCommands(
  commands: CommandRegistry,
  runner: TaskRunner,
  getWindow: () => BrowserWindow | null,
): void {
  commands.register({
    id: "folder.open",
    title: "Open Folder...",
    async run(args) {
      let folder = args.folder as string | undefined;
      if (!folder) {
        const result = await dialog.showOpenDialog(getWindow()!, { properties: ["openDirectory"] });
        if (result.canceled) return;
        folder = result.filePaths[0];
      }
      runner.open(folder);
    },
  });

  commands.register({
    id: "task.run",
    title: "Run Task...",
    async run(args) {
      let name = args.name as string | undefined;
      if (!name) {
        const names = runner.scripts();
        const choice = await dialog.showMessageBox(getWindow()!, {
          message: "Which task do you want to run?",
          buttons: [...names, "Cancel"],
          cancelId: names.length,
        });
        if (choice.response === names.length) return;
        name = names[choice.response];
      }
      runner.start(name);
    },
  });

  commands.register({
    id: "task.stop",
    title: "Stop Task",
    run(args) {
      runner.stop(args.name as string);
    },
  });

  commands.register({
    id: "output.clear",
    title: "Clear Output",
    run() {
      runner.clearOutput();
    },
  });

  commands.register({
    id: "panel.toggle",
    title: "Toggle Panel",
    run(args) {
      getWindow()?.webContents.send("panel:toggle", args.id);
    },
  });
}
