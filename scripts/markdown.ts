export type FencedBlock = {
  fence: string;
  indent: number;
  info: string;
  lines: string[];
  closed: boolean;
};

type ProseKind = "text" | "list" | "code";

export type Section = {
  level: 1 | 2;
  heading: string;
  prose: string[];
  proseKinds: ProseKind[];
  blocks: FencedBlock[];
  lastProseLine: number | undefined;
};

export type Markdown = {
  sections: Section[];
  blocks: FencedBlock[];
  lines: string[];
  leftOpen: "a code block" | "a comment" | undefined;
};

const opening = /^((?: {0,3}(?:[-+*]|\d{1,9}[.)]) )*) {0,3}(`{3,}(?!.*`)|~{3,})\s*(\S*)/;
const heading = /^ {0,3}(#{1,2}) (.*?)\s*$/;
const underline = /^ {0,3}=+\s*$/;
const listOrQuote = /^ {0,3}(?:[-+*]|\d{1,9}[.)])(?:\s|$)|^ {0,3}>/;
const indentedCode = /^(?: {4}|\t)/;
const commentStart = "<!--";
const commentEnd = "-->";

function closes(line: string, { fence, indent }: FencedBlock): boolean {
  return new RegExp(`^ {0,${indent + 3}}${fence[0]}{${fence.length},}\\s*$`).test(line);
}

const codeSpan = /(?<!`)(`+)(?!`).*?(?<!`)\1(?!`)/g;

export function outsideCodeSpans(text: string): string {
  return text.replace(codeSpan, "…");
}

export function hasProse(line: string): boolean {
  return /\p{L}/u.test(outsideCodeSpans(line));
}

export function markerOutsideCodeSpans(text: string, marker: string): number {
  const spans = [...text.matchAll(codeSpan)].map(({ index, 0: span }) => [
    index,
    index + span.length,
  ]);
  for (let at = text.indexOf(marker); at !== -1; at = text.indexOf(marker, at + 1)) {
    if (!spans.some(([start, end]) => at >= start && at < end)) return at;
  }
  return -1;
}

function outsideComments(line: string, inComment: boolean): { text: string; inComment: boolean } {
  let text = "";
  let rest = line;
  let inside = inComment;
  for (;;) {
    const marker = inside ? commentEnd : commentStart;
    const at = inside ? rest.indexOf(marker) : markerOutsideCodeSpans(rest, marker);
    if (at === -1) return { text: inside ? text : text + rest, inComment: inside };
    if (!inside) text += rest.slice(0, at);
    rest = rest.slice(at + marker.length);
    inside = !inside;
  }
}

function showsText(text: string): boolean {
  return text.trim() !== "";
}

function liesWhollyOutsideComments(text: string, line: string): boolean {
  return text === line;
}

function appendProse(
  section: Section | undefined,
  text: string,
  index: number,
  kind: ProseKind,
): void {
  if (section === undefined) return;
  section.prose.push(text);
  section.proseKinds.push(kind);
  if (showsText(text)) section.lastProseLine = index;
}

type Paragraph = { lines: string[]; lastProseLineBefore: number | undefined };

type MarkdownScan = {
  blocks: FencedBlock[];
  sections: Section[];
  open: FencedBlock | undefined;
  inComment: boolean;
  paragraph: Paragraph | "none" | "in a list or quote";
  listOpen: boolean;
};

function readFencedLine(scan: MarkdownScan, open: FencedBlock, line: string): void {
  if (closes(line, open)) {
    open.closed = true;
    scan.open = undefined;
  } else {
    open.lines.push(line);
  }
}

function openFence(scan: MarkdownScan, [, listMarkers, fence, info]: RegExpExecArray): void {
  scan.open = { fence, indent: listMarkers.length, info, lines: [], closed: false };
  scan.blocks.push(scan.open);
  scan.sections.at(-1)?.blocks.push(scan.open);
}

function sectionOf(level: Section["level"], heading: string): Section {
  return { level, heading, prose: [], proseKinds: [], blocks: [], lastProseLine: undefined };
}

function underlined(scan: MarkdownScan, { lines, lastProseLineBefore }: Paragraph): void {
  const section = scan.sections.at(-1);
  if (section !== undefined) {
    section.prose.splice(-lines.length);
    section.proseKinds.splice(-lines.length);
    section.lastProseLine = lastProseLineBefore;
  }
  scan.sections.push(sectionOf(1, lines.map((line) => line.trim()).join(" ")));
}

function paragraphAfter(
  paragraph: MarkdownScan["paragraph"],
  text: string,
  section: Section | undefined,
): MarkdownScan["paragraph"] {
  if (!showsText(text)) return "none";
  if (paragraph === "in a list or quote" || listOrQuote.test(text)) return "in a list or quote";
  if (paragraph !== "none") return { ...paragraph, lines: [...paragraph.lines, text] };
  if (indentedCode.test(text)) return "none";
  return { lines: [text], lastProseLineBefore: section?.lastProseLine };
}

const listContent = /^(?: {2,}|\t)/;

function proseKindOf(
  scan: MarkdownScan,
  before: MarkdownScan["paragraph"],
  text: string,
): ProseKind {
  if (scan.paragraph === "in a list or quote") return "list";
  if (scan.listOpen && listContent.test(text)) return "list";
  return before === "none" && indentedCode.test(text) ? "code" : "text";
}

function readOutsideFence(scan: MarkdownScan, line: string, index: number): void {
  const outside = outsideComments(line, scan.inComment);
  const fence = scan.inComment ? null : opening.exec(outside.text);
  scan.inComment = outside.inComment;
  const { paragraph } = scan;
  scan.paragraph = "none";
  if (fence !== null) return openFence(scan, fence);
  const title = heading.exec(outside.text);
  if (title !== null) {
    scan.listOpen = false;
    scan.sections.push(sectionOf(title[1] === "#" ? 1 : 2, title[2]));
  } else if (typeof paragraph === "object" && underline.test(outside.text)) {
    underlined(scan, paragraph);
  } else {
    scan.paragraph = paragraphAfter(paragraph, outside.text, scan.sections.at(-1));
    if (showsText(outside.text) || liesWhollyOutsideComments(outside.text, line)) {
      const kind = proseKindOf(scan, paragraph, outside.text);
      if (showsText(outside.text)) scan.listOpen = kind === "list";
      appendProse(scan.sections.at(-1), outside.text, index, kind);
    }
  }
}

export function parseMarkdown(text: string): Markdown {
  const lines = text.replaceAll("\r\n", "\n").split("\n");
  const scan: MarkdownScan = {
    blocks: [],
    sections: [],
    open: undefined,
    inComment: false,
    paragraph: "none",
    listOpen: false,
  };
  for (const [index, line] of lines.entries()) {
    if (scan.open === undefined) readOutsideFence(scan, line, index);
    else readFencedLine(scan, scan.open, line);
  }
  const { sections, blocks, open, inComment } = scan;
  const leftOpen = open === undefined ? (inComment ? "a comment" : undefined) : "a code block";
  return { sections, blocks, lines, leftOpen };
}

export function sectionNamed({ sections }: Markdown, name: string): Section | undefined {
  return sections.find(({ level, heading }) => level === 2 && heading === name);
}
