#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { basename } from "node:path";

const byName = new Set(["pkill", "killall"]);
const finders = new Set(["pgrep", "pidof"]);
const wrappers = new Set(["sudo", "exec", "nohup", "env", "command", "nice", "setsid", "xargs"]);
const takesADuration = "timeout";
const listSeparators = new Set([";", "&&", "||", "&", "\n"]);
const commandStarts = new Set([...listSeparators, "|", "(", ")", "$(", "`", "{", "}"]);
const token = /\$\(|&&|\|\||[;&|()`{}\n]|[^\s;&|()`{}]+/g;
const heredoc = /<<-?\s*(['"]?)(\w+)\1/;
const assignment = /^\w+=/;
const quotedOrEscaped = /'[^']*'|"(?:[^"\\]|\\.)*"|\\./g;
const substitution = /\$\([^)]*\)?|`[^`]*`/g;
const comment = /(^|\s)#.*$/gm;

function withoutHeredocs(command) {
  const kept = [];
  let delimiter;
  for (const line of command.split("\n")) {
    if (delimiter !== undefined) {
      if (line.trim() === delimiter) delimiter = undefined;
      continue;
    }
    kept.push(line);
    delimiter = heredoc.exec(line.replaceAll("<<<", ""))?.[2];
  }
  return kept.join("\n");
}

function withoutLiteralText(command) {
  return command
    .replace(quotedOrEscaped, (text) =>
      text.startsWith('"') ? ` ${(text.match(substitution) ?? []).join(" ")} ` : " ",
    )
    .replace(comment, "$1");
}

function commandsOf(command) {
  /** @type {string[][]} */
  const lists = [[]];
  let start = true;
  let skipNext = false;
  for (const word of withoutLiteralText(withoutHeredocs(command)).match(token) ?? []) {
    if (listSeparators.has(word)) lists.push([]);
    if (commandStarts.has(word)) {
      start = true;
      continue;
    }
    if (!start) continue;
    if (skipNext || word.startsWith("-") || assignment.test(word) || wrappers.has(word)) {
      skipNext = false;
      continue;
    }
    if (word === takesADuration) {
      skipNext = true;
      continue;
    }
    lists.at(-1).push(basename(word));
    start = false;
  }
  return lists;
}

function refusalOf(command) {
  for (const names of commandsOf(command)) {
    const named = names.find((name) => byName.has(name));
    if (named !== undefined) return `${named} stops every process whose name matches`;
    const finder = names.find((name) => finders.has(name));
    if (finder !== undefined && names.includes("kill")) {
      return `kill with the pids ${finder} finds stops every process whose name matches`;
    }
  }
  return undefined;
}

const input = JSON.parse(readFileSync(0, "utf8"));
const refusal = refusalOf(input.tool_input?.command ?? "");
if (refusal !== undefined) {
  console.error(
    `Refused: ${refusal}, so it can stop another agent's processes or another worktree's server. Stop only the processes you started, by pid: keep the pid when you start one, with $! in the shell, and run kill <pid>.`,
  );
  process.exit(2);
}
