import { type Markdown, parseMarkdown, sectionNamed } from "#/scripts/markdown.ts";

export const imagesStart = "<!-- before-after -->";
export const imagesEnd = "<!-- /before-after -->";
export const caseLine = "- Case: ";

type ShownCase = {
  readonly line: string;
  readonly images: readonly string[];
  readonly explained: boolean;
  readonly evidenceLines: number;
};

export const shownImage = /^ {0,3}!\[(?<text>.*)\]\((?<address>https:\/\/\S+)\)\s*$/;
const evidenceEnd = "Images";
const explanation = /^ {0,3}\d+\. .*\p{L}/u;

export function shownCasesOf(markdown: Markdown): ShownCase[] {
  const endedAtImages = markdown.lines.map((line) =>
    line.trim() === imagesStart ? evidenceEnd : line,
  );
  const prose = sectionNamed(parseMarkdown(endedAtImages.join("\n")), "Verification")?.prose ?? [];
  return prose.flatMap((line, at) => {
    if (!line.startsWith(caseLine)) return [];
    const after = prose.slice(at + 1);
    const end = after.findIndex(
      (next) => next.trim() !== "" && !shownImage.test(next) && !explanation.test(next),
    );
    const evidence = end === -1 ? after : after.slice(0, end);
    const images = evidence.flatMap((next) => shownImage.exec(next)?.groups?.address ?? []);
    return [
      {
        line,
        images,
        explained: evidence.some((next) => explanation.test(next)),
        evidenceLines: images.length === 0 ? 0 : evidence.length,
      },
    ];
  });
}

export function caseImageProblems(markdown: Markdown): string[] {
  const cases = shownCasesOf(markdown);
  const seen = new Set<string>();
  return cases.flatMap(({ line, images, explained }) => {
    const repeated = images.filter((image) => seen.has(image));
    for (const image of images) seen.add(image);
    return [
      ...(images.length > 0 && explained
        ? []
        : [
            `The case line "${line}" has no ${images.length === 0 ? "image" : "explanation"} under it. A reader checks each case without the video, so put below the line, each on a line of its own, "![<the case>](<https URL>)" with the state before the action beside the state after it, and "1. <what to look at in frame 1>" for each red frame. scripts/pack-video-evidence.ts makes the image from the stills that caption takes while the drive records.`,
          ]),
      ...repeated.map(
        (image) =>
          `The case line "${line}" shows ${image}, which an earlier case shows too. Give each case an image of its own.`,
      ),
    ];
  });
}
