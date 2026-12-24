import { DatesProvider, useDatesContext } from "@osechi/dates";
import type { JSX } from "@solidjs/web";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

function Shown() {
  const dates = useDatesContext();
  return <output aria-label="Locale">{dates.locale}</output>;
}

const meta = {
  component: DatesProvider,
  argTypes: argTypesOf(DatesProvider),
  args: { settings: { locale: "ja" }, children: (() => <Shown />) as unknown as JSX.Element },
} satisfies ComponentMeta<typeof DatesProvider>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = {
  ...configuratorOf(meta),
  args: { settings: { locale: "ja" }, children: "Inside the provider" },
};

export const GivesItsSettings: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status", { name: "Locale" })).toHaveTextContent("ja");
  },
};
