import { readFileSync } from "node:fs";
import { basename } from "node:path";

const byName = new Set(["pkill", "killall"]);
const finders = new Set(["pgrep", "pidof"]);
const wrappers = new Set([
  "sudo",
  "exec",
  "nohup",
  "env",
  "command",
  "nice",
  "setsid",
  "xargs",
  "{",
  "}",
]);
const takesADuration = "timeout";
const assignment = /^\w+=/;
const escapedInDoubleQuotes = new Set(["$", "`", '"', "\\", "\n"]);
const escapedInBackquotes = new Set(["$", "`", "\\"]);

function sourceOf(text) {
  return { text, at: 0, heredocs: [] };
}

function atEnd(source) {
  return source.at >= source.text.length;
}

function nextChar(source) {
  return source.text[source.at++] ?? "";
}

function skipPast(source, end) {
  const found = source.text.indexOf(end, source.at);
  const stop = found === -1 ? source.text.length : found;
  const skipped = source.text.slice(source.at, stop);
  source.at = stop + end.length;
  return skipped;
}

function skipArithmetic(source) {
  for (let depth = 2; depth > 0 && !atEnd(source); source.at++) {
    if (source.text[source.at] === "(") depth++;
    if (source.text[source.at] === ")") depth--;
  }
}

function skipHeredocBodies(source) {
  for (const { delimiter, stripsTabs } of source.heredocs.splice(0)) {
    while (!atEnd(source)) {
      const line = skipPast(source, "\n");
      if ((stripsTabs ? line.replace(/^\t+/, "") : line) === delimiter) break;
    }
  }
}

function backquotedText(source) {
  let body = "";
  while (!atEnd(source)) {
    const char = nextChar(source);
    if (char === "`") break;
    body +=
      char === "\\" && escapedInBackquotes.has(source.text[source.at]) ? nextChar(source) : char;
  }
  return body;
}

function ansiCQuotedText(source) {
  let text = "";
  while (!atEnd(source)) {
    const char = nextChar(source);
    if (char === "'") break;
    text += char === "\\" ? nextChar(source) : char;
  }
  return text;
}

function readSubstitution(scope) {
  const { source } = scope;
  if (source.text.startsWith("((", source.at)) {
    source.at += 2;
    skipArithmetic(source);
    return true;
  }
  if (source.text[source.at] !== "(") return false;
  source.at++;
  readCommands(source, scope.lists, true);
  return true;
}

function readBackquoted(scope) {
  readCommands(sourceOf(backquotedText(scope.source)), scope.lists, false);
}

const inDoubleQuotes = {
  "\\": ({ source }) => {
    const next = nextChar(source);
    return escapedInDoubleQuotes.has(next) ? next : `\\${next}`;
  },
  $: (scope) => (readSubstitution(scope) ? "" : "$"),
  "`": (scope) => {
    readBackquoted(scope);
    return "";
  },
};

function doubleQuotedText(scope) {
  let text = "";
  while (!atEnd(scope.source)) {
    const char = nextChar(scope.source);
    if (char === '"') break;
    text += inDoubleQuotes[char]?.(scope) ?? char;
  }
  return text;
}

function takeWord(names, command, word) {
  if (!command.start) return;
  if (command.skip > 0) {
    command.skip--;
    return;
  }
  if (word.startsWith("-") || assignment.test(word) || wrappers.has(word)) return;
  if (word === takesADuration) {
    command.skip = 1;
    return;
  }
  names.push(basename(word));
  command.start = false;
}

function append(scope, text) {
  scope.word = (scope.word ?? "") + text;
}

function endWord(scope) {
  const { word } = scope;
  if (word === undefined) return;
  scope.word = undefined;
  if (scope.heredoc !== undefined) {
    scope.source.heredocs.push({ delimiter: word, stripsTabs: scope.heredoc === "<<-" });
    scope.heredoc = undefined;
    return;
  }
  takeWord(scope.lists.at(-1), scope.command, word);
}

function startCommand(scope) {
  endWord(scope);
  scope.command = { start: true, skip: 0 };
}

function startList(scope) {
  startCommand(scope);
  scope.lists.push([]);
}

function readLessThan(scope) {
  const { source } = scope;
  if (source.text.startsWith("<<", source.at)) {
    source.at += 2;
    append(scope, "<<<");
    return;
  }
  if (source.text[source.at] !== "<") {
    append(scope, "<");
    return;
  }
  endWord(scope);
  source.at++;
  scope.heredoc = source.text[source.at] === "-" ? "<<-" : "<<";
  if (scope.heredoc === "<<-") source.at++;
}

const unquoted = {
  " ": endWord,
  "\t": endWord,
  "\n": (scope) => {
    endWord(scope);
    skipHeredocBodies(scope.source);
    startList(scope);
  },
  ";": startList,
  "&": startList,
  "|": (scope) => {
    if (scope.source.text[scope.source.at] !== "|") return startCommand(scope);
    scope.source.at++;
    return startList(scope);
  },
  "(": (scope) => {
    scope.depth++;
    startCommand(scope);
  },
  ")": (scope) => {
    scope.depth--;
    startCommand(scope);
  },
  "'": (scope) => append(scope, skipPast(scope.source, "'")),
  '"': (scope) => append(scope, doubleQuotedText(scope)),
  "\\": (scope) => {
    const next = nextChar(scope.source);
    if (next !== "\n") append(scope, next);
  },
  $: (scope) => {
    if (scope.source.text[scope.source.at] === "'") {
      scope.source.at++;
      return append(scope, ansiCQuotedText(scope.source));
    }
    return append(scope, readSubstitution(scope) ? "" : "$");
  },
  "`": (scope) => {
    readBackquoted(scope);
    append(scope, "");
  },
  "#": (scope) => {
    if (scope.word !== undefined) return append(scope, "#");
    const newline = scope.source.text.indexOf("\n", scope.source.at);
    scope.source.at = newline === -1 ? scope.source.text.length : newline;
    return undefined;
  },
  "<": readLessThan,
};

function readCommands(source, lists, inSubstitution) {
  const scope = { source, lists, command: { start: true, skip: 0 }, depth: 0 };
  while (!atEnd(source)) {
    const char = nextChar(source);
    if (char === ")" && inSubstitution && scope.depth === 0) break;
    (unquoted[char] ?? append)(scope, char);
  }
  endWord(scope);
}

function commandsOf(command) {
  const lists = [[]];
  readCommands(sourceOf(command), lists, false);
  return lists;
}

function refusalOf(command) {
  for (const names of commandsOf(command)) {
    const named = [...byName].find((name) => names.includes(name));
    if (named !== undefined) return `${named} stops every process whose name matches`;
    const finder = [...finders].find((name) => names.includes(name));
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
