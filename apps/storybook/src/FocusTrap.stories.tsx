import { Button, FocusTrap } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: FocusTrap,
  argTypes: argTypesOf(FocusTrap),
  args: { active: false, children: undefined },
  render: (args) => (
    <>
      <Button>Outside</Button>
      <FocusTrap {...args}>
        {args.children ?? (
          <div data-testid="trap">
            <button
              type="button"
              style="min-width: 4rem; min-height: 2rem; margin: 4px; color: CanvasText; background: Canvas; border: 1px solid CanvasText"
            >
              First
            </button>
            <button
              type="button"
              style="min-width: 4rem; min-height: 2rem; margin: 4px; color: CanvasText; background: Canvas; border: 1px solid CanvasText"
            >
              Second
            </button>
          </div>
        )}
      </FocusTrap>
    </>
  ),
} satisfies ComponentMeta<typeof FocusTrap>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const HoldingFocusInItsElement: Story = {
  args: { active: true },
  play: async ({ canvas }) => {
    const trap = canvas.getByTestId("trap");
    await waitFor(() => expect(trap).toContainElement(document.activeElement as HTMLElement));
  },
};

export const Inactive: Story = {
  play: async ({ canvas }) => {
    await new Promise((resolve) => setTimeout(resolve, 50));
    await expect(canvas.getByTestId("trap")).not.toContainElement(
      document.activeElement as HTMLElement,
    );
  },
};

export const GivingInnerRefItsElement: Story = {
  args: { innerRef: fn() },
  play: async ({ args, canvas }) => {
    await waitFor(() => expect(args.innerRef).toHaveBeenCalledWith(canvas.getByTestId("trap")));
  },
};
