import type { Markdown } from "#/scripts/markdown.ts";
import { shownImage } from "#/scripts/pull-request-cases.ts";

export type AddedPart = { readonly component: string; readonly prop?: string };

type PropsByComponent = Readonly<
  Record<string, readonly { readonly name: string; readonly shared: boolean }[]>
>;

const imageText = /^ {0,3}!\[(.*)\]\(/;
const listed = /`([^`]+)`/g;

function ownProps(components: PropsByComponent, component: string): string[] {
  return (components[component] ?? []).filter(({ shared }) => !shared).map(({ name }) => name);
}

export function partsAdded(before: PropsByComponent, after: PropsByComponent): AddedPart[] {
  return Object.keys(after).flatMap((component): AddedPart[] => {
    const known = new Set((before[component] ?? []).map(({ name }) => name));
    const props = ownProps(after, component).filter((prop) => !known.has(prop));
    const isNew = !Object.hasOwn(before, component);
    return isNew && props.length === 0
      ? [{ component }]
      : props.map((prop) => ({ component, prop }));
  });
}

function nameOf({ component, prop }: AddedPart): string {
  return prop === undefined ? component : `${component}.${prop}`;
}

function namesShownBy(line: string): string[] {
  const text = shownImage.test(line) ? (imageText.exec(line)?.[1] ?? "") : "";
  return text.split(/[^\w.$-]+/).map((word) => word.replace(/\.+$/, ""));
}

function namesExcusedBy(line: string, excuse: string): string[] {
  if (!line.startsWith(excuse)) return [];
  const reason = line.slice(excuse.length).replaceAll(listed, "");
  return /\p{L}/u.test(reason) ? [...line.matchAll(listed)].map(([, name = ""]) => name) : [];
}

export function partImageProblems(
  { sections }: Markdown,
  added: readonly AddedPart[],
  excuse: string,
): string[] {
  const prose = sections.flatMap((section) => section.prose);
  const answered = new Set(
    prose.flatMap((line) => [...namesShownBy(line), ...namesExcusedBy(line, excuse)]),
  );
  const missing = added.map(nameOf).filter((name) => !answered.has(name));
  return missing.length === 0
    ? []
    : [
        `The pull request adds ${missing.join(", ")}, but no image in the body names ${missing.length === 1 ? "it" : "them"}. A reader checks that each part and each prop works from its image. Take a still of each from its story, with the prop off beside on or the state before beside the state after, and write each name in the text of an image line, as "![${missing[0]}: <what it shows>](<https URL>)". One image can name several. When no image can show one, write "${excuse}\`${missing[0]}\` <reason>" in ## Verification.`,
      ];
}
