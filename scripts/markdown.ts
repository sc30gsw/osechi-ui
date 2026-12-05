export type FencedBlock = {
  fence: string;
  info: string;
  lines: string[];
  closed: boolean;
};

export type Section = {
  level: 1 | 2;
  heading: string;
  prose: string[];
  blocks: FencedBlock[];
  lastProseLine: number | undefined;
};

export type Markdown = { sections: Section[]; blocks: FencedBlock[]; lines: string[] };

const opening = /^ {0,3}(`{3,}|~{3,})\s*([^\s`]*)/;
const heading = /^(#{1,2}) (.*?)\s*$/;
const commentStart = "<!--";
const commentEnd = "-->";

function closes(line: string, { fence }: FencedBlock): boolean {
  return new RegExp(`^ {0,3}${fence[0]}{${fence.length},}\\s*$`).test(line);
}

const codeSpan = /(`+)[^`]*?\1/g;

function markerOutsideCodeSpans(text: string, marker: string): number {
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

function appendProse(section: Section | undefined, text: string, index: number): void {
  if (section === undefined) return;
  section.prose.push(text);
  if (showsText(text)) section.lastProseLine = index;
}

type MarkdownScan = {
  blocks: FencedBlock[];
  sections: Section[];
  open: FencedBlock | undefined;
  inComment: boolean;
};

function readFencedLine(scan: MarkdownScan, open: FencedBlock, line: string): void {
  if (closes(line, open)) {
    open.closed = true;
    scan.open = undefined;
  } else {
    open.lines.push(line);
  }
}

function openFence(scan: MarkdownScan, [, fence, info]: RegExpExecArray): void {
  scan.open = { fence, info, lines: [], closed: false };
  scan.blocks.push(scan.open);
  scan.sections.at(-1)?.blocks.push(scan.open);
}

function sectionOf([, marks, title]: RegExpExecArray): Section {
  return {
    level: marks === "#" ? 1 : 2,
    heading: title,
    prose: [],
    blocks: [],
    lastProseLine: undefined,
  };
}

function readOutsideFence(scan: MarkdownScan, line: string, index: number): void {
  const outside = outsideComments(line, scan.inComment);
  const fence = scan.inComment ? null : opening.exec(outside.text);
  scan.inComment = outside.inComment;
  if (fence !== null) return openFence(scan, fence);
  const title = heading.exec(outside.text);
  if (title !== null) {
    scan.sections.push(sectionOf(title));
  } else if (showsText(outside.text) || liesWhollyOutsideComments(outside.text, line)) {
    appendProse(scan.sections.at(-1), outside.text, index);
  }
}

export function parseMarkdown(text: string): Markdown {
  const lines = text.replaceAll("\r\n", "\n").split("\n");
  const scan: MarkdownScan = { blocks: [], sections: [], open: undefined, inComment: false };
  for (const [index, line] of lines.entries()) {
    if (scan.open === undefined) readOutsideFence(scan, line, index);
    else readFencedLine(scan, scan.open, line);
  }
  return { sections: scan.sections, blocks: scan.blocks, lines };
}
