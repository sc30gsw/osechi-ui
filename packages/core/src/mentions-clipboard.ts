import {
  type Edited,
  type MentionConfig,
  type MentionText,
  onceReplaced,
  placeInPlain,
  type Range,
  rangeInValue,
  readMentions,
} from "#/src/mention-text.ts";
import { selectionStateOf } from "#/src/mention-answers.ts";
import { withPlainNewlines } from "#/src/mention-lines.ts";

const ownType = "application/x-osechi-mentions";
const markupAttribute = "data-osechi-mentions";

export function withWholeMentions(text: MentionText, selected: Range): Range {
  const { start, end } = rangeInValue(text, selected);
  return { start: placeInPlain(text, start), end: placeInPlain(text, end) };
}

export function writeMentions(
  { clipboardData, currentTarget }: ClipboardEvent & { readonly currentTarget: HTMLElement },
  text: MentionText,
  copied: Range,
): void {
  if (clipboardData === null) return;
  const plain = text.plain.slice(copied.start, copied.end);
  clipboardData.setData("text/plain", plain);
  const states = text.spans.flatMap((span) => selectionStateOf(span, copied) ?? []);
  if (states.length > 0 && states.every((state) => state === "full")) {
    const { start, end } = rangeInValue(text, copied);
    const markup = text.value.slice(start, end);
    const shown = currentTarget.ownerDocument.createElement("span");
    shown.setAttribute(markupAttribute, markup);
    shown.style.whiteSpace = "pre-wrap";
    shown.textContent = plain;
    clipboardData.setData(ownType, markup);
    clipboardData.setData("text/html", shown.outerHTML);
  }
}

function markupIn(clipboard: DataTransfer): string {
  const own = clipboard.getData(ownType);
  if (own.length > 0) return own;
  const page = new DOMParser().parseFromString(clipboard.getData("text/html"), "text/html");
  return page.querySelector(`[${markupAttribute}]`)?.getAttribute(markupAttribute) ?? "";
}

export function oncePasted(
  clipboard: DataTransfer | null,
  text: MentionText,
  selected: Range,
  configs: readonly MentionConfig[],
  { singleLine, maxLength }: { readonly singleLine: boolean; readonly maxLength: number },
): Edited | undefined {
  if (clipboard === null) return undefined;
  const markup = withPlainNewlines(markupIn(clipboard), singleLine);
  const plain = withPlainNewlines(clipboard.getData("text/plain"), singleLine);
  if (markup.length === 0 || readMentions(markup, configs).plain !== plain) return undefined;
  const next = onceReplaced(text, selected, markup, configs);
  const isTooLong = maxLength >= 0 && readMentions(next.value, configs).plain.length > maxLength;
  return isTooLong ? undefined : next;
}
