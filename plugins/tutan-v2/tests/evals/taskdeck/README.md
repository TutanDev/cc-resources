# Taskdeck

Taskdeck runs the npm scripts of a repository and shows their output.
Open a folder with **File > Open Folder**, and the Tasks panel lists the scripts in its `package.json`.
Click **Run** beside a script to start it, and **Stop** to end it.
The Output panel shows what the running scripts print.

## Settings

Taskdeck reads `~/.taskdeck/settings.json` when it starts:

```json
{
  "theme": "dark",
  "outputLines": 500
}
```

`theme` is `light` or `dark`.
`outputLines` is how many lines the Output panel keeps.

## Your own panels

Put a `.js` file in `~/.taskdeck/panels/`, and Taskdeck shows it as a panel on the right the next time it starts.
A panel exports `render(root, api)`.
`api.execute(id, args)` runs a command, and `api.snapshot()` returns the open folder's scripts and which ones run.

## Commands

[docs/COMMANDS.md](docs/COMMANDS.md) lists the commands that menus and keys run.

## Build

```
npm install
npm start
```
