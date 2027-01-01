import type { JSX } from "@solidjs/web";
import type { GivenToPart } from "#/src/parts.ts";
import { flag, type SliderControl } from "#/src/slider-control.ts";
import { type SliderMarkPart, SliderMarks } from "#/src/slider-marks.tsx";
import type { SliderRootProps } from "#/src/slider-props.ts";
import { percentOf } from "#/src/slider-values.ts";

type SliderTrackProps = {
  readonly slider: SliderRootProps;
  readonly inverted: boolean | undefined;
  readonly control: SliderControl;
  readonly filled: { readonly from?: number; readonly to: number };
  readonly part: (
    name: "trackContainer" | "track" | "bar" | SliderMarkPart,
    given?: GivenToPart,
  ) => object;
  readonly children: JSX.Element;
};

export function SliderTrack(props: SliderTrackProps): JSX.Element {
  const percent = (value: number) => percentOf(value, props.control.ruler());
  const span = () => {
    const from = props.filled.from;
    const offset = from === undefined ? 0 : percent(from);
    return { offset, width: percent(props.filled.to) - offset };
  };
  const isFilled = (mark: number) => {
    const from = props.filled.from;
    const to = props.filled.to;
    return props.inverted
      ? mark >= to || (from !== undefined && mark <= from)
      : mark <= to && (from === undefined || mark >= from);
  };
  const bar = props.part("bar", () => ({
    style: {
      "--slider-bar-offset": `calc(${span().offset}% - var(--slider-inset))`,
      "--slider-bar-width": `calc(${span().width}% + 2 * var(--slider-inset))`,
    },
  }));
  return (
    <div
      {...props.part("trackContainer")}
      {...props.control.flags}
      ref={props.control.follow}
      onMouseEnter={() => props.control.setHovered(true)}
      onMouseLeave={() => props.control.setHovered(false)}
    >
      <div {...props.part("track")} {...props.control.flags} data-inverted={flag(props.inverted)}>
        <div {...bar} {...props.control.flags} data-inverted={flag(props.inverted)} />
        <SliderMarks
          marks={props.slider.marks}
          percentOf={percent}
          isFilled={isFilled}
          part={props.part}
          flags={props.control.flags}
        />
        {props.children}
      </div>
    </div>
  );
}
