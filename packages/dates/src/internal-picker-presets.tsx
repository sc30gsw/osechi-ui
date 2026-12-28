import type { JSX } from "@solidjs/web";
import { createSignal, For } from "solid-js";
import { useTabIndex } from "#/src/internal-tab-index.tsx";
import type { StyledPart } from "#/src/internal-date-list.tsx";
import type { PickerPreset, PickerPresetPart } from "#/src/internal-picker-settings.ts";
import type { DatePickerType } from "#/src/types.ts";

type PickerPresetsProps = {
  presets: readonly PickerPreset<DatePickerType>[];
  part: (name: PickerPresetPart) => StyledPart;
  onChoose: (value: PickerPreset<DatePickerType>["value"]) => void;
};

const stepOf: Readonly<Record<string, 1 | -1>> = { ArrowDown: 1, ArrowUp: -1 };

export function PickerPresets(props: PickerPresetsProps): JSX.Element {
  const tabIndex = useTabIndex();
  const [reached, setReached] = createSignal(0);
  const buttons: HTMLButtonElement[] = [];
  const stop = () => Math.min(reached(), props.presets.length - 1);
  const move = (event: KeyboardEvent, from: number) => {
    const step = stepOf[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const to = from + step;
    if (to >= 0 && to < props.presets.length) buttons[to].focus();
  };
  return (
    <div {...props.part("presetsList")}>
      <For each={props.presets} keyed={false}>
        {(preset, index) => (
          <button
            {...props.part("presetButton")}
            ref={(button) => {
              buttons[index] = button;
            }}
            type="button"
            data-preset=""
            tabindex={tabIndex(index === stop())}
            onClick={() => props.onChoose(preset().value)}
            onFocus={() => setReached(index)}
            onKeyDown={(event) => move(event, index)}
            onMouseDown={(event) => event.preventDefault()}
          >
            {preset().label}
          </button>
        )}
      </For>
    </div>
  );
}
