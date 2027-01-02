export type TagRules = {
  readonly most: number;
  readonly allowsDuplicates: boolean;
  readonly isDuplicate: (tag: string, held: readonly string[]) => boolean;
  readonly isValid: (tag: string, held: readonly string[]) => boolean;
};

export type AskedTag = {
  readonly tag: string;
  readonly change: "added" | "addedAgain" | "duplicate" | "full" | "invalid";
};

export type TagsOnceAsked = {
  readonly tags: readonly string[];
  readonly asked: readonly AskedTag[];
};

export const isSameTag = (tag: string, held: readonly string[]): boolean =>
  held.some((each) => each.toLowerCase() === tag.toLowerCase());

export const splitTags = (text: string, splitChars: readonly string[]): readonly string[] =>
  splitChars
    .reduce<readonly string[]>((parts, char) => parts.flatMap((part) => part.split(char)), [text])
    .map((part) => part.trim())
    .filter((part) => part !== "");

const splitsIn = (text: string, splitChars: readonly string[]): number =>
  splitChars
    .filter((char) => char !== "")
    .reduce((count, char) => count + text.split(char).length - 1, 0);

export const hasNewSplit = (text: string, before: string, splitChars: readonly string[]): boolean =>
  splitsIn(text, splitChars) > splitsIn(before, splitChars);

function changeOf(tag: string, held: readonly string[], rules: TagRules): AskedTag["change"] {
  if (!rules.isValid(tag, held)) return "invalid";
  const isRepeated = rules.isDuplicate(tag, held);
  if (isRepeated && !rules.allowsDuplicates) return "duplicate";
  if (held.length >= rules.most) return "full";
  return isRepeated ? "addedAgain" : "added";
}

export function tagsOnceAsked(
  held: readonly string[],
  wanted: readonly string[],
  rules: TagRules,
): TagsOnceAsked {
  let tags = held;
  const asked = wanted.map((tag) => {
    const change = changeOf(tag, tags, rules);
    if (change === "added" || change === "addedAgain") tags = [...tags, tag];
    return { tag, change };
  });
  return { tags, asked };
}

export function textOnceAsked(asked: AskedTag | undefined, before: string): string {
  if (asked === undefined || asked.change === "full") return before;
  return asked.change === "invalid" ? asked.tag : "";
}

export const refusedText = (asked: readonly AskedTag[], splitChars: readonly string[]): string =>
  asked
    .filter(({ change }) => change === "invalid")
    .map(({ tag }) => tag)
    .join(splitChars[0] ?? "");
