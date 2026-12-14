import { readFileSync } from "node:fs";
import { basename } from "node:path";

const reservedWords = ["if", "then", "else", "elif", "do", "while", "until", "!", "time", "{", "}"];
const wrappers = new Set([
  ...reservedWords,
  "sudo",
  "exec",
  "nohup",
  "env",
  "command",
  "nice",
  "setsid",
  "timeout",
  "xargs",
]);
const optionsWithAnArgument = new Set([
  ..."-u -g -C -D -h -p -R -r -t -T -U".split(" ").map((option) => `sudo ${option}`),
  "exec -a",
  "env -u",
  "env -C",
  "nice -n",
  "timeout -s",
  "timeout -k",
  ..."-a -d -E -I -L -n -P -s".split(" ").map((option) => `xargs ${option}`),
]);
const operandsBeforeTheCommand = new Map([["timeout", 1]]);
const lookups = new Set(["command -v", "command -V"]);
const ioNumber = /^\d+$/;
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

function newCommand() {
  return { start: true, wrapper: "", optionArgument: false, operands: 0, args: undefined };
}

function takeWord(commands, command, word) {
  if (!command.start) {
    command.args?.push(word);
    return;
  }
  if (command.optionArgument) {
    command.optionArgument = false;
    return;
  }
  if (lookups.has(`${command.wrapper} ${word}`)) {
    command.start = false;
    return;
  }
  if (optionsWithAnArgument.has(`${command.wrapper} ${word}`)) {
    command.optionArgument = true;
    return;
  }
  if (word.startsWith("-") || assignment.test(word)) return;
  if (command.operands > 0) {
    command.operands--;
    return;
  }
  if (wrappers.has(word)) {
    command.wrapper = word;
    command.operands = operandsBeforeTheCommand.get(word) ?? 0;
    return;
  }
  command.args = [];
  commands.push({ name: basename(word), args: command.args });
  command.start = false;
}

function append(scope, text) {
  scope.word = (scope.word ?? "") + text;
}

function endWord(scope) {
  const { word } = scope;
  if (word === undefined) return;
  scope.word = undefined;
  const { target } = scope;
  scope.target = undefined;
  if (target === "<<" || target === "<<-") {
    scope.source.heredocs.push({ delimiter: word, stripsTabs: target === "<<-" });
  }
  if (target === undefined) takeWord(scope.lists.at(-1), scope.command, word);
}

function startCommand(scope) {
  endWord(scope);
  scope.command = newCommand();
}

function startList(scope) {
  startCommand(scope);
  scope.lists.push([]);
}

function startRedirection(scope) {
  if (ioNumber.test(scope.word ?? "")) scope.word = undefined;
  endWord(scope);
}

function readProcessSubstitution(scope) {
  scope.source.at++;
  readCommands(scope.source, scope.lists, true);
  append(scope, "");
}

function readLessThan(scope) {
  const { source } = scope;
  startRedirection(scope);
  if (source.text[source.at] === "(") return readProcessSubstitution(scope);
  const operator = ["<<<", "<<-", "<<", "<&", "<>", "<"].find((each) =>
    source.text.startsWith(each, source.at - 1),
  );
  source.at += operator.length - 1;
  scope.target = operator;
  return undefined;
}

function readGreaterThan(scope) {
  const { source } = scope;
  startRedirection(scope);
  if (source.text[source.at] === "(") return readProcessSubstitution(scope);
  if (">|&".includes(source.text[source.at] ?? "-")) source.at++;
  scope.target = ">";
  return undefined;
}

function readAmpersand(scope) {
  const { source } = scope;
  if (source.text[source.at] !== ">") return startList(scope);
  source.at += source.text[source.at + 1] === ">" ? 2 : 1;
  endWord(scope);
  scope.target = ">";
  return undefined;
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
  "&": readAmpersand,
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
    if (scope.source.text[scope.source.at] === "$") {
      scope.source.at++;
      return append(scope, "$$");
    }
    if (scope.source.text[scope.source.at] === "{") return readParameterExpansion(scope);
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
  ">": readGreaterThan,
};

function readProcessSubstitutionOrChar(scope, char) {
  if (scope.source.text[scope.source.at] === "(") return readProcessSubstitution(scope);
  return append(scope, char);
}

const inParameterExpansion = {
  ...Object.fromEntries(["'", '"', "\\", "$", "`"].map((char) => [char, unquoted[char]])),
  "<": readProcessSubstitutionOrChar,
  ">": readProcessSubstitutionOrChar,
};

function readParameterExpansion(scope) {
  const { source } = scope;
  source.at++;
  append(scope, "${");
  while (!atEnd(source)) {
    const char = nextChar(source);
    if (char === "}") return append(scope, "}");
    (inParameterExpansion[char] ?? append)(scope, char);
  }
  return undefined;
}

function readCommands(source, lists, inSubstitution) {
  const scope = { source, lists, command: newCommand(), depth: 0 };
  while (!atEnd(source)) {
    const char = nextChar(source);
    if (char === ")" && inSubstitution && scope.depth === 0) break;
    (unquoted[char] ?? append)(scope, char);
  }
  endWord(scope);
}

export function commandsOf(command) {
  const lists = [[]];
  readCommands(sourceOf(command), lists, false);
  return lists;
}

const gitOptionsWithAnArgument = new Set([
  "-C",
  "-c",
  "--git-dir",
  "--work-tree",
  "--namespace",
  "--config-env",
  "--attr-source",
]);
const asksForHelp = new Set(["--help", "-h"]);
const expandsUnseen = /^(?:\$.*)?$/;

function gitSubcommandOf(args) {
  if (asksForHelp.has(args[0])) return undefined;
  for (let at = 0; at < args.length; at++) {
    if (gitOptionsWithAnArgument.has(args[at])) at++;
    else if (!args[at].startsWith("-") && !expandsUnseen.test(args[at])) {
      return { subcommand: args[at], rest: args.slice(at + 1) };
    }
  }
  return undefined;
}

export function gitCommandsOf(command) {
  return commandsOf(command)
    .flat()
    .filter(({ name }) => name === "git")
    .flatMap(({ args }) => gitSubcommandOf(args) ?? []);
}

export function refuseBashCommandWhen(refusalOf) {
  const input = JSON.parse(readFileSync(0, "utf8"));
  const refusal = refusalOf(input.tool_input?.command ?? "");
  if (refusal === undefined) return;
  console.error(`Refused: ${refusal}`);
  process.exit(2);
}
