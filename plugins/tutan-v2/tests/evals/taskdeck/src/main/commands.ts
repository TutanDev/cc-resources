// The command registry: menus and keyboard shortcuts run commands through it by id.
export type CommandArgs = Record<string, unknown>;

export interface Command {
  id: string;
  title: string;
  run(args: CommandArgs): unknown;
}

export class CommandRegistry {
  private readonly commands = new Map<string, Command>();

  register(command: Command): void {
    if (this.commands.has(command.id)) throw new Error(`Command ${command.id} is already registered`);
    this.commands.set(command.id, command);
  }

  async execute(id: string, args: CommandArgs = {}): Promise<unknown> {
    const command = this.commands.get(id);
    if (!command) {
      console.warn(`Unknown command ${id}`);
      return undefined;
    }
    return command.run(args);
  }

  list(): Command[] {
    return [...this.commands.values()];
  }
}
