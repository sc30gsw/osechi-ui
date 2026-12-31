import { hasProse, type Markdown, sectionNamed } from "#/scripts/markdown.ts";
import { shownImage } from "#/scripts/pull-request-cases.ts";

export type AddedPart = { readonly component: string; readonly prop?: string };

type Prop = {
  readonly name: string;
  readonly shared: boolean;
  readonly callable: boolean;
  readonly type: string;
};
type PropsByComponent = Readonly<Record<string, readonly Prop[]>>;

const unseenNames = new Set(["id", "zIndex"]);
const eventHandlerName = /^on[A-Z]/;
const returnsNothing = /^\([^]*\) => void$/;

function canBeSeen({ name, callable, type }: Prop): boolean {
  const onlyCalls = callable && (eventHandlerName.test(name) || returnsNothing.test(type));
  return !unseenNames.has(name) && !onlyCalls;
}

const listed = /`([^`]+)`/g;

function ownPropsToSee(components: PropsByComponent, component: string): string[] {
  return (components[component] ?? [])
    .filter((prop) => !prop.shared && canBeSeen(prop))
    .map(({ name }) => name);
}

export function partsAdded(before: PropsByComponent, after: PropsByComponent): AddedPart[] {
  return Object.keys(after).flatMap((component): AddedPart[] => {
    const known = new Set((before[component] ?? []).map(({ name }) => name));
    const props = ownPropsToSee(after, component).filter((prop) => !known.has(prop));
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
  const text = shownImage.exec(line)?.groups?.text ?? "";
  return text.split(/[^\w.$-]+/).map((word) => word.replace(/\.+$/, ""));
}

function namesExcusedBy(line: string, excuse: string): string[] {
  return line.startsWith(excuse) && hasProse(line.slice(excuse.length))
    ? [...line.matchAll(listed)].map(([, name = ""]) => name)
    : [];
}

export function partImageProblems(
  markdown: Markdown,
  added: readonly AddedPart[],
  excuse: string,
): string[] {
  const prose = markdown.sections.flatMap((section) => section.prose);
  const verification = sectionNamed(markdown, "Verification")?.prose ?? [];
  const answered = new Set([
    ...prose.flatMap(namesShownBy),
    ...verification.flatMap((line) => namesExcusedBy(line, excuse)),
  ]);
  const missing = added.map(nameOf).filter((name) => !answered.has(name));
  return missing.length === 0
    ? []
    : [
        `The pull request adds ${missing.join(", ")}, but no image in the body names ${missing.length === 1 ? "it" : "them"}. A reader checks each part, and each prop that changes the look, from its image. Take a still of each from its story, with the prop off beside on or the state before beside the state after, and write each name in the text of an image line, as "![${missing[0]}: <what it shows>](<https URL>)". One image can name several. When one changes nothing that a person sees, write "${excuse}\`${missing[0]}\` <reason>" in ## Verification.`,
      ];
}
