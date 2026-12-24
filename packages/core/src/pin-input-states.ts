export type PinCells = readonly string[];

export type PinType = "alphanumeric" | "number" | RegExp;

export type PinRules = {
  readonly type: PinType;
  readonly manageFocus: boolean;
  readonly readOnly: boolean;
  readonly digitKeysOnly: boolean;
};

export type PinStep = { readonly cells?: PinCells; readonly focus?: number };

export type PinKey = Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey">;

const patterns: Readonly<Record<string, RegExp>> = {
  alphanumeric: /^[a-zA-Z0-9]+$/,
  number: /^[0-9]+$/,
};

export function accepts(type: PinType, text: string): boolean {
  const pattern = typeof type === "string" ? patterns[type] : type;
  return pattern !== undefined && text.search(pattern) !== -1;
}

export function pinCells(length: number, text = ""): PinCells {
  const given = text.trim();
  return Array.from({ length: Math.max(0, length) }, (_, index) =>
    (given[index] ?? "").replace(" ", ""),
  );
}

export function cellsOfLength(length: number, cells: PinCells): PinCells {
  return cells.length === Math.max(0, length) ? cells : pinCells(length, cells.join(""));
}

export function pinText(cells: PinCells): string {
  return cells.join("");
}

export function isFilled(cells: PinCells): boolean {
  return cells.every((cell) => cell !== "");
}

const putIn = (cells: PinCells, index: number, character: string): PinCells =>
  cells.map((cell, at) => (at === index ? character : cell));

const movedTo = (cells: PinCells, index: number, { manageFocus }: PinRules): PinStep =>
  manageFocus && index >= 0 && index < cells.length ? { focus: index } : {};

const firstFreeOrLast = (cells: PinCells): number => {
  const free = cells.indexOf("");
  return free === -1 ? cells.length - 1 : free;
};

const characterAdded = (shown: string, text: string): string =>
  text[1] === shown ? text[0] : text[1];

export function typedStep(
  cells: PinCells,
  index: number,
  text: string,
  rules: PinRules,
  composing: boolean,
): PinStep | undefined {
  if (text === "") return { cells: putIn(cells, index, "") };
  if (text.length > 2) {
    if (!accepts(rules.type, text)) return composing ? undefined : {};
    const filled = pinCells(cells.length, text);
    return { cells: filled, ...movedTo(cells, text.length, rules) };
  }
  const character = text.length === 2 ? characterAdded(cells[index], text) : text;
  if (accepts(rules.type, character)) {
    return { cells: putIn(cells, index, character), ...movedTo(cells, index + 1, rules) };
  }
  if (composing) return undefined;
  return text.length === 2 ? {} : { cells: putIn(cells, index, "") };
}

const isRefusedByDigitKeys = ({ key, ctrlKey, metaKey }: PinKey): boolean =>
  key.length === 1 && !ctrlKey && !metaKey && Number.isNaN(Number(key));

export function keyStep(
  cells: PinCells,
  index: number,
  pressed: PinKey,
  rules: PinRules,
): PinStep | undefined {
  if (rules.digitKeysOnly && isRefusedByDigitKeys(pressed)) return {};
  switch (pressed.key) {
    case "ArrowLeft":
      return movedTo(cells, index - 1, rules);
    case "ArrowRight":
    case " ":
      return movedTo(cells, index + 1, rules);
    case "Delete":
      return rules.readOnly ? {} : { cells: putIn(cells, index, "") };
    case "Backspace":
      if (rules.readOnly) return {};
      if (cells[index] === "") return movedTo(cells, index - 1, rules);
      return {
        cells: putIn(cells, index, ""),
        ...(index === cells.length - 1 ? {} : movedTo(cells, index - 1, rules)),
      };
    default:
      return pressed.key === cells[index] && !pressed.ctrlKey && !pressed.metaKey
        ? movedTo(cells, index + 1, rules)
        : undefined;
  }
}

export function pasteStep(cells: PinCells, pasted: string, rules: PinRules): PinStep {
  const text = pasted.replace(/\s+/g, "");
  if (rules.readOnly || !accepts(rules.type, text)) return {};
  const filled = pinCells(cells.length, text);
  return { cells: filled, focus: firstFreeOrLast(filled) };
}

export function typedEarlyStep(texts: PinCells, rules: PinRules): PinStep {
  if (!accepts(rules.type, texts.join(""))) return {};
  const cells = texts.every((text) => text.length < 2)
    ? texts
    : pinCells(texts.length, texts.join(""));
  return { cells, ...movedTo(cells, firstFreeOrLast(cells), rules) };
}

export function completes(announced: boolean, shown: PinCells, next: PinCells): boolean {
  return isFilled(next) && !(announced && isFilled(shown));
}
