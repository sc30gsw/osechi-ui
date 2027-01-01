import type { JSX } from "@solidjs/web";
import { For, merge, Show } from "solid-js";
import type { MentionProps } from "#/src/mention.tsx";
import type { MentionSpan, MentionText, Range } from "#/src/mention-text.ts";
import { type MentionSelectionState, selectionStateOf } from "#/src/mention-answers.ts";
import type { GivenToPart } from "#/src/parts.ts";
import { styleOf } from "#/src/styles-api.ts";
import { useTheme } from "#/src/theme-context.ts";

/** @public */
export type MentionsRenderMentionInput = {
  readonly id: string;
  readonly display: string;
  readonly trigger: string;
  /** What the selection does to the mention. A caret is `inside` it or at its `boundary`, and a selection holds it in `full` or in part (`partial`). Otherwise it is `null`, also for a selection that only ends or starts at its edge. */
  readonly selectionState: MentionSelectionState | null;
};

export type RenderMention = (mention: MentionsRenderMentionInput) => JSX.Element;

type LayerPart = "highlighter" | "highlight";

type Piece =
  | { readonly key: string; readonly text: string; readonly span?: never }
  | { readonly key: string; readonly text?: never; readonly span: MentionSpan };

type TextLayerProps = {
  readonly text: MentionText;
  readonly selected: Range;
  readonly anchorAt: number;
  readonly singleLine: boolean;
  readonly minRows: number | undefined;
  readonly maxRows: number | undefined;
  readonly sources: readonly MentionProps[];
  readonly renderMention: RenderMention | undefined;
  readonly onMentionPressed: ((caret: number) => void) | undefined;
  readonly part: (name: LayerPart, given?: GivenToPart) => object;
  readonly ref: (element: HTMLElement) => void;
  readonly anchorRef: (element: HTMLElement) => void;
};

function piecesOf({ plain, spans }: MentionText, from: number, to: number): readonly Piece[] {
  const pieces: Piece[] = [];
  const seen = new Map<string, number>();
  let read = from;
  for (const span of spans) {
    const { start, end } = span.inPlain;
    if (start < from || end > to) continue;
    if (start > read) pieces.push({ key: `text ${pieces.length}`, text: plain.slice(read, start) });
    const name = `${span.source} ${span.id}`;
    const count = seen.get(name) ?? 0;
    seen.set(name, count + 1);
    pieces.push({ key: `mention ${name} ${count}`, span });
    read = end;
  }
  if (read < to) pieces.push({ key: `text ${pieces.length}`, text: plain.slice(read, to) });
  return pieces;
}

const takesThePress =
  'a[href], button, input, select, textarea, label, [tabindex], [contenteditable]:not([contenteditable="false"]), [role="button"], [role="link"]';

function MentionInText(props: {
  readonly span: MentionSpan;
  readonly of: TextLayerProps;
}): JSX.Element {
  const theme = useTheme();
  const source = () => props.of.sources[props.span.source];
  const state = () => selectionStateOf(props.span, props.of.selected);
  const mention: MentionsRenderMentionInput = {
    get id() {
      return props.span.id;
    },
    get display() {
      return props.span.display;
    },
    get trigger() {
      return props.span.trigger;
    },
    get selectionState() {
      return state();
    },
  };
  const highlight = props.of.part("highlight", () => ({
    class: source()?.class,
    style: styleOf(source()?.style, theme()),
    "data-trigger": props.span.trigger,
    "data-mention-selection": state() ?? undefined,
  }));
  return (
    <span
      {...highlight}
      role="presentation"
      onMouseDown={(event) => {
        const { currentTarget, target, clientX } = event;
        const pressed = props.of.onMentionPressed;
        if (props.of.renderMention === undefined || pressed === undefined) return;
        const taker = target instanceof Element ? target.closest(takesThePress) : null;
        if (taker !== null && currentTarget.contains(taker)) return;
        event.preventDefault();
        const { left, width } = currentTarget.getBoundingClientRect();
        const shown = props.span.inPlain;
        pressed(clientX < left + width / 2 ? shown.start : shown.end);
      }}
    >
      {props.of.renderMention?.(mention) ?? props.span.text}
    </span>
  );
}

export function MentionsTextLayer(props: TextLayerProps): JSX.Element {
  const anchorAt = () => {
    const at = Math.min(props.anchorAt, props.text.plain.length);
    const around = props.text.spans.find(({ inPlain }) => inPlain.start < at && at < inPlain.end);
    return around?.inPlain.start ?? at;
  };
  const pieces = (list: () => readonly Piece[]) => (
    <For each={list()} keyed={(piece) => piece.key}>
      {(piece) => (
        <Show when={piece().span} fallback={piece().text}>
          {(span) => <MentionInText span={span()} of={props} />}
        </Show>
      )}
    </For>
  );
  const layer = props.part("highlighter", () => ({
    style: { "--mentions-min-rows": props.minRows, "--mentions-max-rows": props.maxRows },
    "data-single-line": props.singleLine ? "" : undefined,
    "data-interactive":
      props.renderMention !== undefined && props.onMentionPressed !== undefined ? "" : undefined,
  }));
  return (
    <div {...merge(layer, { "aria-hidden": "true" as const })} ref={props.ref}>
      {pieces(() => piecesOf(props.text, 0, anchorAt()))}
      <span ref={props.anchorRef} data-mentions-anchor="" />
      {pieces(() => piecesOf(props.text, anchorAt(), props.text.plain.length))}
      <Show when={props.text.plain.endsWith("\n")}> </Show>
    </div>
  );
}
