// Builds the application menu from the command registry.
import { Menu } from "electron";
import { CommandRegistry } from "./commands";

const MENU: Record<string, string[]> = {
  File: ["folder.open"],
  Tasks: ["task.run", "task.stop"],
  View: ["output.clear"],
};

export function buildMenu(commands: CommandRegistry): void {
  const titles = new Map(commands.list().map((command) => [command.id, command.title]));
  const template = Object.entries(MENU).map(([label, ids]) => ({
    label,
    submenu: ids.map((id) => ({ label: titles.get(id) ?? id, click: () => void commands.execute(id) })),
  }));
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}
