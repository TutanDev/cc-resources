// Starts Taskdeck: reads the settings, registers the commands, opens the window and loads the panels.
import { app, BrowserWindow } from "electron";
import path from "node:path";
import { CommandRegistry } from "./commands";
import { registerBuiltinCommands } from "./builtin-commands";
import { bindKeys } from "./keys";
import { buildMenu } from "./menu";
import { PanelHost } from "./panels";
import { registerIpc } from "./ipc";
import { loadSettings, saveSettings, Settings } from "./settings";
import { TaskRunner } from "./tasks";

let window: BrowserWindow | null = null;
let settings: Settings;
const runner = new TaskRunner();

app.whenReady().then(() => {
  settings = loadSettings();
  runner.outputLines = settings.outputLines;

  window = new BrowserWindow({
    width: 1100,
    height: 720,
    webPreferences: { preload: path.join(__dirname, "../preload.js") },
  });

  const commands = new CommandRegistry();
  registerBuiltinCommands(commands, runner, () => window);

  const panels = new PanelHost();
  panels.loadBuiltins();
  panels.loadUserPanels(path.join(app.getPath("home"), ".taskdeck", "panels"));

  registerIpc(commands, runner, panels, () => window);
  buildMenu(commands);
  bindKeys(window, commands);

  window.loadFile(path.join(__dirname, "../renderer/index.html"), { query: { theme: settings.theme } });
  if (settings.lastFolder) runner.open(settings.lastFolder);
});

app.on("window-all-closed", () => {
  settings.lastFolder = runner.folder ?? undefined;
  saveSettings(settings);
  runner.stopAll();
  app.quit();
});
