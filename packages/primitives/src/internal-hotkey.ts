import type { HotkeyItem } from "#/src/types.ts";

type ParsedHotkey = {
  readonly alt: boolean;
  readonly ctrl: boolean;
  readonly meta: boolean;
  readonly shift: boolean;
  readonly mod: boolean;
  readonly key: string | undefined;
};

export type KeyChord = Pick<
  KeyboardEvent,
  "key" | "code" | "altKey" | "ctrlKey" | "metaKey" | "shiftKey"
>;

const keyNames: Readonly<Record<string, string>> = Object.freeze({
  " ": "space",
  spacebar: "space",
  "+": "plus",
  "[plus]": "plus",
  "-": "minus",
  "*": "asterisk",
  "/": "slash",
  esc: "escape",
  up: "arrowup",
  down: "arrowdown",
  left: "arrowleft",
  right: "arrowright",
});

const modifierNames = ["alt", "ctrl", "meta", "shift", "mod"] as const;

const letterCode = /^key(?=[a-z]$)/;
const characterCode = /^(?:key(?=[a-z]$)|digit(?=\d$))/;
const composingKeyCode = 229;

export function keyName(key: string): string {
  const lower = key.toLowerCase();
  return Object.hasOwn(keyNames, lower) ? keyNames[lower] : lower;
}

export function codeName(code: string): string {
  return keyName(code).replace(characterCode, "");
}

export function parseHotkey(hotkey: string): ParsedHotkey {
  const parts = hotkey.split("+").map((part) => part.trim().toLowerCase());
  const key = parts.find((part) => !modifierNames.some((name) => name === part));
  return {
    alt: parts.includes("alt"),
    ctrl: parts.includes("ctrl"),
    meta: parts.includes("meta"),
    shift: parts.includes("shift"),
    mod: parts.includes("mod"),
    key: key === undefined || key === "" ? undefined : keyName(key).replace(letterCode, ""),
  };
}

export function matchesHotkey(
  hotkey: ParsedHotkey,
  chord: KeyChord,
  usePhysicalKeys: boolean,
): boolean {
  if (hotkey.key === undefined) return false;
  if (hotkey.alt !== chord.altKey || hotkey.shift !== chord.shiftKey) return false;
  if (hotkey.mod) {
    if (!chord.ctrlKey && !chord.metaKey) return false;
  } else if (hotkey.ctrl !== chord.ctrlKey || hotkey.meta !== chord.metaKey) {
    return false;
  }
  return usePhysicalKeys
    ? codeName(chord.code) === codeName(hotkey.key)
    : keyName(chord.key) === hotkey.key;
}

export function isComposing(event: Pick<KeyboardEvent, "isComposing" | "keyCode">): boolean {
  return event.isComposing || event.keyCode === composingKeyCode;
}

export function runHotkeys(event: KeyboardEvent, items: readonly HotkeyItem[]): void {
  if (event.defaultPrevented || isComposing(event)) return;
  for (const [hotkey, handler, options] of items) {
    if (!matchesHotkey(parseHotkey(hotkey), event, options?.usePhysicalKeys ?? false)) continue;
    if (options?.preventDefault ?? true) event.preventDefault();
    handler(event);
  }
}
