import { elementOf } from "@ui-sdk/core/observe";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { controlsOutOfReach } from "#/tests/agent-reach.ts";
import { fixtureNames, fixtureView, inThePage } from "#/tests/fixture-view.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import { atRest } from "#/tests/moments.ts";

const { AgentFields } = await import("#/dist/agent.jsx");
const { createAgent } = await import("#/dist/headless.js");

const outOfReach: readonly {
  readonly names: readonly ComponentName[];
  readonly because: string;
}[] = [
  {
    names: ["TooltipFloating"],
    because: "the control is a button that the fixture writes itself",
  },
  {
    names: ["Input", "InputBase", "MenuItem", "PickerControl", "PillsInputField"],
    because: "the field or the menu that it is a part of tells the agent",
  },
  {
    names: ["Autocomplete", "Cascader", "ComboboxSearch", "MultiSelect", "Select"],
    because: "no options kind yet for a list that opens",
  },
  {
    names: [
      "Calendar",
      "CalendarHeader",
      "DatePicker",
      "Day",
      "MiniCalendar",
      "Month",
      "MonthPicker",
      "QuarterPicker",
      "WeekPicker",
      "YearPicker",
    ],
    because: "no date kind yet",
  },
  {
    names: [
      "EditableCancelTrigger",
      "EditableEditTrigger",
      "EditableInput",
      "EditablePreview",
      "EditableSubmitTrigger",
      "EditableTextarea",
    ],
    because: "no kind yet for a text that turns into a field",
  },
  {
    names: ["AlphaSlider", "HueSlider", "ImageCropperControls", "Slider"],
    because: "no slider kind yet",
  },
  {
    names: ["Chip", "SegmentedControl"],
    because: "not told as a choice yet",
  },
  {
    names: ["Dropzone", "FileInput"],
    because: "no file kind yet",
  },
  {
    names: ["DataGrid", "DataGridClearSelection"],
    because: "the buttons of this package are not told yet",
  },
];

const reasonOf = (name: ComponentName) => outOfReach.find(({ names }) => names.includes(name));

afterEach(() => {
  vi.unstubAllGlobals();
});

test.for(fixtureNames)(
  "an agent sees every control of %s, or the list says why not",
  async (name) => {
    vi.stubGlobal("__UI_SDK_STRICT__", false);
    const agent = await createAgent();
    inThePage(() => <AgentFields>{fixtureView(name, {})}</AgentFields>);
    await atRest();
    const missed = controlsOutOfReach(agent, elementOf, document.body);
    if (reasonOf(name)) {
      expect(missed, `${name} is in reach now: take it out of the list`).not.toEqual([]);
    } else {
      expect(missed, "tell the agent of it, or write in the list why not").toEqual([]);
    }
  },
);
