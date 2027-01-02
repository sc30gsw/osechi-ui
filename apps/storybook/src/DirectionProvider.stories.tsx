import { Button, createDirection, DirectionProvider } from "@osechi/core";
import type { JSX } from "@solidjs/web";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf, opensUnchanged } from "#/configurator-story.tsx";

const html = () => document.documentElement;
const inside = "Inside the provider";

function DirectionButtons() {
  const { dir, setDirection, toggleDirection } = createDirection();
  return (
    <>
      <output aria-label="Direction">{dir()}</output>
      <Button onClick={() => toggleDirection()}>Toggle direction</Button>
      <Button onClick={() => setDirection("rtl")}>Right to left</Button>
    </>
  );
}

const meta = {
  component: DirectionProvider,
  argTypes: argTypesOf(DirectionProvider),
  args: {
    children: (() => (
      <>
        <p>{inside}</p>
        <DirectionButtons />
      </>
    )) as unknown as JSX.Element,
  },
  beforeEach: () => {
    const before = html().getAttribute("dir");
    html().removeAttribute("dir");
    return () => {
      if (before === null) html().removeAttribute("dir");
      else html().setAttribute("dir", before);
    };
  },
} satisfies ComponentMeta<typeof DirectionProvider>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = {
  ...configuratorOf(meta, { children: inside }),
  play: opensUnchanged,
};

export const StartsFromItsInitialDirection: Story = {
  args: { initialDirection: "rtl", detectDirection: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status", { name: "Direction" })).toHaveTextContent("rtl");
    await expect(html()).not.toHaveAttribute("dir");
  },
};

export const WritesTheDirectionOnHtml: Story = {
  args: { initialDirection: "ltr" },
  play: async ({ canvas }) => {
    const shown = canvas.getByRole("status", { name: "Direction" });
    await userEvent.click(canvas.getByRole("button", { name: "Toggle direction" }));
    await expect(shown).toHaveTextContent("rtl");
    await expect(html()).toHaveAttribute("dir", "rtl");
    await userEvent.click(canvas.getByRole("button", { name: "Toggle direction" }));
    await expect(shown).toHaveTextContent("ltr");
    await expect(html()).toHaveAttribute("dir", "ltr");
    await userEvent.click(canvas.getByRole("button", { name: "Right to left" }));
    await expect(shown).toHaveTextContent("rtl");
    await expect(html()).toHaveAttribute("dir", "rtl");
  },
};

export const FollowsTheDirOfHtml: Story = {
  args: { detectDirection: true },
  play: async ({ canvas }) => {
    const shown = canvas.getByRole("status", { name: "Direction" });
    await expect(shown).toHaveTextContent("ltr");
    html().setAttribute("dir", "rtl");
    await waitFor(() => expect(shown).toHaveTextContent("rtl"));
    html().setAttribute("dir", "ltr");
    await waitFor(() => expect(shown).toHaveTextContent("ltr"));
  },
};

export const IgnoresTheDirOfHtmlWithoutDetection: Story = {
  args: { detectDirection: false },
  play: async ({ canvas }) => {
    html().setAttribute("dir", "rtl");
    await new Promise((resolve) => setTimeout(resolve));
    await expect(canvas.getByRole("status", { name: "Direction" })).toHaveTextContent("ltr");
  },
};
