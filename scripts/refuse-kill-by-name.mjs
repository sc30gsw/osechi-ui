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
  let out = "";
  let quote;
  let depth = 0;
  for (let at = 0; at < command.length; at += 1) {
    const char = command[at];
    if (quote === "'") {
      if (char === "'") quote = undefined;
    } else if (quote === '"' && depth === 0) {
      if (char === "\\") at += 1;
      else if (char === '"') quote = undefined;
      else if (command.startsWith("$(", at)) {
        depth = 1;
        out += " $(";
        at += 1;
      }
    } else if (char === "\\") {
      at += 1;
    } else if (char === "'" || char === '"') {
      if (depth === 0) quote = char;
      out += " ";
    } else if (char === "#" && (at === 0 || /\s/.test(command[at - 1]))) {
      const end = command.indexOf("\n", at);
      at = end === -1 ? command.length : end - 1;
    } else {
      if (depth > 0 && char === "(") depth += 1;
      if (depth > 0 && char === ")") depth -= 1;
      out += char;
    }
  }
  return out;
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
