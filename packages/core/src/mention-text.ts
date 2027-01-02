/** @public */
export type MentionSerializer = {
  /** Names the format, for example the template it is made from. */
  readonly id: string;
  /** The text that stores a mention in the value. */
  readonly insert: (mention: { readonly id: string; readonly display: string }) => string;
  /** Finds every mention that this format has stored in a value. */
  readonly findAll: (value: string) => readonly {
    readonly markup: string;
    readonly index: number;
    readonly id: string;
    readonly display?: string | null;
  }[];
};

/** @public */
export type MentionSourceConfig = {
  /** What the user types to be given suggestions: a text, or a `RegExp` that matches one. `@` unless given. */
  trigger?: string | RegExp;
  /** How a mention is stored in the value: a template with `__display__` and `__id__`, or a serializer. Unless given, the trigger and then `[__display__](__id__)`, or `DEFAULT_MENTION_MARKUP` for a `RegExp`. */
  markup?: string | MentionSerializer;
  /** The text shown for a stored mention. Its `display` unless given. */
  displayTransform?: (id: string, display: string) => string;
  /** Shows the trigger before the text of a mention. */
  withTrigger?: boolean;
};

/** @public */
export type MentionOccurrence = {
  readonly id: string;
  readonly display: string;
  /** Where the mention starts in the value. */
  readonly index: number;
  /** Where the mention starts in the text that is shown. */
  readonly plainTextIndex: number;
  /** The trigger of its source, an empty text for a `RegExp`. */
  readonly trigger: string;
};

export type MentionConfig = {
  readonly trigger: string;
  readonly serializer: MentionSerializer;
  readonly shownText: (id: string, display: string) => string;
  readonly shownId: (id: string) => string;
};

export type Range = { readonly start: number; readonly end: number };

export type MentionSpan = {
  readonly source: number;
  readonly id: string;
  readonly display: string;
  readonly trigger: string;
  readonly text: string;
  readonly inValue: Range;
  readonly inPlain: Range;
};

export type MentionText = {
  readonly value: string;
  readonly plain: string;
  readonly spans: readonly MentionSpan[];
};

export type Edited = { readonly value: string; readonly caret: number };

/**
 * The template that stores a mention while a source has a `RegExp` as its trigger and no `markup`.
 * @public
 */
export const DEFAULT_MENTION_MARKUP = "@[__display__](__id__)";

const escaped = (text: string) => text.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);

/**
 * Makes a serializer from a template, for example `@[__display__](__id__)`.
 * @public
 */
export function createMarkupSerializer(template: string): MentionSerializer {
  const pattern = escaped(template)
    .replace("__display__", String.raw`(?<display>[^\n]+?)`)
    .replace("__id__", String.raw`(?<id>[^\n]+?)`);
  return {
    id: template,
    insert: ({ id, display }) =>
      template.replaceAll(/__id__|__display__/g, (place, index) => {
        if (template.indexOf(place) !== index) return place;
        return place === "__id__" ? id : display;
      }),
    findAll: (value) =>
      Array.from(value.matchAll(new RegExp(pattern, "g")), ({ 0: markup, index, groups }) => {
        const id = groups?.["id"] ?? groups?.["display"] ?? "";
        return { markup, index, id, display: groups?.["display"] ?? id };
      }),
  };
}

export const defaultTrigger = "@";

function writtenTrigger(given: string | RegExp | undefined) {
  const trigger = given ?? defaultTrigger;
  return typeof trigger === "string" ? trigger : undefined;
}

export function mentionConfigOf({
  trigger,
  markup,
  displayTransform = (_id, display) => display,
  withTrigger,
}: MentionSourceConfig): MentionConfig {
  const written = writtenTrigger(trigger);
  const format =
    markup ?? (written === undefined ? DEFAULT_MENTION_MARKUP : `${written}[__display__](__id__)`);
  const before = withTrigger === true && written !== undefined ? written : "";
  return {
    trigger: written ?? "",
    serializer: typeof format === "string" ? createMarkupSerializer(format) : format,
    shownText: (id, display) => before + displayTransform(id, display),
    shownId: (id) => before + id,
  };
}

export function readMentions(value: string, configs: readonly MentionConfig[]): MentionText {
  const found = configs
    .flatMap((config, source) =>
      config.serializer.findAll(value).map((mention) => ({ ...mention, config, source })),
    )
    .filter(({ markup }) => markup.length > 0)
    .toSorted((one, other) => one.index - other.index);
  const spans: MentionSpan[] = [];
  let plain = "";
  let read = 0;
  for (const { markup, index, id, display, config, source } of found) {
    if (index < read) continue;
    plain += value.slice(read, index);
    read = index + markup.length;
    const shown = display ?? id;
    const text = config.shownText(id, shown);
    spans.push({
      source,
      id,
      display: shown,
      trigger: config.trigger,
      text,
      inValue: { start: index, end: read },
      inPlain: { start: plain.length, end: plain.length + text.length },
    });
    plain += text;
  }
  return { value, plain: plain + value.slice(read), spans };
}

type Side = "inValue" | "inPlain";

function placeIn(
  { spans }: MentionText,
  at: number,
  from: Side,
  to: Side,
  edge: keyof Range,
): number {
  const inside = spans.find((span) => span[from].start < at && at < span[from].end);
  if (inside !== undefined) return inside[to][edge];
  const before = spans.findLast((span) => span[from].end <= at);
  return before === undefined ? at : before[to].end + at - before[from].end;
}

export const placeInPlain = (text: MentionText, at: number): number =>
  placeIn(text, at, "inValue", "inPlain", "start");

export function rangeInValue(text: MentionText, { start, end }: Range): Range {
  return {
    start: placeIn(text, start, "inPlain", "inValue", "start"),
    end: placeIn(text, end, "inPlain", "inValue", "end"),
  };
}

export function onceReplaced(
  text: MentionText,
  range: Range,
  inserted: string,
  configs: readonly MentionConfig[],
): Edited {
  const { start, end } = rangeInValue(text, range);
  const value = text.value.slice(0, start) + inserted + text.value.slice(end);
  return { value, caret: placeInPlain(readMentions(value, configs), start + inserted.length) };
}

function sameStart(one: string, other: string, most: number): number {
  let length = 0;
  while (length < most && one[length] === other[length]) length += 1;
  return length;
}

export function changeIn(
  before: string,
  after: string,
  selectedBefore: Range,
  caretAfter: number,
): { readonly range: Range; readonly inserted: string } {
  const kept = after.slice(caretAfter);
  const isKept = before.endsWith(kept);
  const end = before.length - (isKept ? kept.length : 0);
  const lastOfAfter = isKept ? caretAfter : after.length;
  const replacesASelection =
    isKept && selectedBefore.start < selectedBefore.end && selectedBefore.end === end;
  const most = Math.min(end, lastOfAfter, replacesASelection ? selectedBefore.start : Infinity);
  const start = sameStart(before, after, most);
  if (isKept) return { range: { start, end }, inserted: after.slice(start, lastOfAfter) };
  let same = 0;
  while (
    same < Math.min(end, lastOfAfter) - start &&
    before.at(-1 - same) === after.at(-1 - same)
  ) {
    same += 1;
  }
  return {
    range: { start, end: end - same },
    inserted: after.slice(start, lastOfAfter - same),
  };
}

export const occurrenceOf = ({
  id,
  display,
  trigger,
  inValue,
  inPlain,
}: MentionSpan): MentionOccurrence => ({
  id,
  display,
  index: inValue.start,
  plainTextIndex: inPlain.start,
  trigger,
});

export function textOfIds(
  { value, spans }: MentionText,
  configs: readonly MentionConfig[],
): string {
  let text = "";
  let read = 0;
  for (const { id, source, inValue } of spans) {
    text += value.slice(read, inValue.start) + (configs[source]?.shownId(id) ?? id);
    read = inValue.end;
  }
  return text + value.slice(read);
}

/**
 * The mentions that a value holds, for example to send them when a form is submitted. Without
 * `config`, it reads the format of one source whose trigger is `@`.
 * @public
 */
export function getMentions(
  value: string,
  config: readonly MentionSourceConfig[] = [{}],
): MentionOccurrence[] {
  return readMentions(value, config.map(mentionConfigOf)).spans.map(occurrenceOf);
}

const groupsIn = (pattern: RegExp) => (new RegExp(`${pattern.source}|`).exec("") ?? []).length - 1;

/**
 * The pattern that finds, at the end of the text before the caret, a trigger and what is typed after
 * it. Its first group is both, its second what is typed. A `RegExp` with two groups or more is
 * taken as such a pattern.
 * @public
 */
export function makeTriggerRegex(
  trigger: string | RegExp = "@",
  { allowSpaceInQuery = false }: { readonly allowSpaceInQuery?: boolean } = {},
): RegExp {
  const isText = typeof trigger === "string";
  const flags = isText ? "" : trigger.flags.replaceAll(/[gy]/g, "");
  if (!isText && groupsIn(trigger) >= 2) return new RegExp(trigger.source, flags);
  const source = isText ? escaped(trigger) : trigger.source;
  const letter = allowSpaceInQuery ? String.raw`[^\n]` : String.raw`\S`;
  return new RegExp(
    String.raw`(?:^|\s)(?<mentionTyped>(?:${source})(?<mentionQuery>(?:(?!${source})${letter})*))$`,
    flags,
  );
}

export type MentionQuery = {
  readonly source: number;
  readonly text: string;
  readonly start: number;
  readonly end: number;
};

export function queryAt(
  { plain, spans }: MentionText,
  caret: number,
  patterns: readonly RegExp[],
): MentionQuery | undefined {
  const before = plain.slice(0, caret);
  const found = patterns
    .flatMap((pattern, source) => {
      const match = pattern.exec(before);
      const typed = match?.groups?.["mentionTyped"] ?? match?.[1];
      if (match === null || typed === undefined) return [];
      const text = match.groups?.["mentionQuery"] ?? match[2] ?? "";
      return [{ source, text, start: before.length - typed.length, end: caret }];
    })
    .reduce<MentionQuery | undefined>(
      (nearest, each) => (nearest !== undefined && nearest.start >= each.start ? nearest : each),
      undefined,
    );
  const isInAMention = spans.some(
    ({ inPlain }) => inPlain.start < caret && inPlain.end > (found?.start ?? caret),
  );
  return isInAMention ? undefined : found;
}
