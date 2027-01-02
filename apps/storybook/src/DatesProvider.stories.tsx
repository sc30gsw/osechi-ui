import { DatesProvider, WeekdaysRow } from "@osechi/dates";
import type { JSX } from "@solidjs/web";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf, opensUnchanged } from "#/configurator-story.tsx";
import { headerNames } from "#/header-names.ts";

function Weekdays() {
  return (
    <table>
      <thead>
        <WeekdaysRow />
      </thead>
    </table>
  );
}

const meta = {
  component: DatesProvider,
  argTypes: argTypesOf(DatesProvider),
  args: { settings: { locale: "ja" }, children: (() => <Weekdays />) as unknown as JSX.Element },
} satisfies ComponentMeta<typeof DatesProvider>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = {
  ...configuratorOf(meta, { children: "Inside the provider" }),
  play: opensUnchanged,
};

export const Locale: Story = {
  args: { settings: { locale: "ja" } },
  play: async ({ canvas }) => {
    await expect(headerNames(canvas)).toEqual(["月", "火", "水", "木", "金", "土", "日"]);
  },
};

export const FirstDayOfWeek: Story = {
  args: { settings: { firstDayOfWeek: 0 } },
  play: async ({ canvas }) => {
    await expect(headerNames(canvas)).toEqual(["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]);
  },
};
