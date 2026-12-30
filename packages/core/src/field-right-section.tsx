import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import type { SectionLoader } from "#/src/loader-in-section.ts";
import { compiledClass } from "#/src/part-sources.ts";
import { rendersSomething } from "#/src/renders-something.ts";

/** @public */
export type ClearSectionMode = "both" | "rightSection" | "clear";

const styles = stylex.create({
  both: {
    alignItems: "center",
    display: "flex",
    gap: "0.125rem",
    justifyContent: "center",
  },
  clear: {
    "::after": {
      insetBlock: {
        default: null,
        "@media (pointer: coarse)": "calc((100% - 2.5rem) / 2)",
      },
      insetInlineEnd: { default: null, "@media (pointer: coarse)": "-0.125rem" },
      insetInlineStart: { default: null, "@media (pointer: coarse)": "calc(100% - 2.375rem)" },
    },
  },
});

export const clearButtonTarget = compiledClass(styles.clear);

type FieldRightSectionProps = {
  readonly given: JSX.Element;
  readonly loader: SectionLoader;
  readonly chevron: JSX.Element;
  readonly clearButton: JSX.Element;
  readonly clearable: boolean;
  readonly unstyled: boolean | undefined;
  readonly mode: ClearSectionMode | undefined;
};

export function FieldRightSection(props: FieldRightSectionProps): JSX.Element {
  const showsClear = () => props.clearable && props.mode !== "rightSection";
  const loader = children(() => props.loader({ beside: showsClear() }));
  const given = children(() => props.given);
  const section = () => (
    <Show
      when={rendersSomething(loader())}
      fallback={
        <Show when={rendersSomething(given())} fallback={props.chevron}>
          {given()}
        </Show>
      }
    >
      {loader()}
    </Show>
  );
  return (
    <Show when={showsClear()} fallback={section()}>
      <Show when={props.mode !== "clear"} fallback={props.clearButton}>
        <div
          class={props.unstyled ? undefined : compiledClass(styles.both)}
          data-combined-clear-section=""
        >
          {props.clearButton}
          {section()}
        </div>
      </Show>
    </Show>
  );
}
