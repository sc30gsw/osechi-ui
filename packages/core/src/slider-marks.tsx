import type { JSX } from "@solidjs/web";
import { children, For, Show } from "solid-js";
import { rendersSomething } from "#/src/renders-something.ts";

/** @public */
export type SliderMark = {
  /** Where the mark is, in the values of the slider. */
  value: number;
  /** Shown beside the track at the mark. */
  label?: JSX.Element;
  /** Draws neither the mark nor its label. `restrictToMarks` still counts it. */
  hidden?: boolean;
};

export type SliderMarkPart = "markWrapper" | "mark" | "markLabel";

type SliderMarksProps = {
  readonly marks: readonly SliderMark[] | undefined;
  readonly percentOf: (value: number) => number;
  readonly isFilled: (value: number) => boolean;
  readonly part: (
    name: SliderMarkPart,
    given?: () => { readonly style: JSX.CSSProperties },
  ) => object;
  readonly flags: object;
};

export function SliderMarks(props: SliderMarksProps): JSX.Element {
  const filled = (mark: SliderMark) => (props.isFilled(mark.value) ? "" : undefined);
  return (
    <For each={(props.marks ?? []).filter(({ hidden }) => !hidden)} keyed={false}>
      {(mark) => {
        const label = children(() => mark().label);
        const wrapper = props.part("markWrapper", () => ({
          style: { "--mark-offset": `${props.percentOf(mark().value)}%` },
        }));
        const dot = props.part("mark");
        return (
          <div {...wrapper} {...props.flags}>
            <div {...dot} {...props.flags} data-filled={filled(mark())} />
            <Show when={rendersSomething(label())}>
              <div {...props.part("markLabel")} {...props.flags} data-filled={filled(mark())}>
                {label()}
              </div>
            </Show>
          </div>
        );
      }}
    </For>
  );
}
