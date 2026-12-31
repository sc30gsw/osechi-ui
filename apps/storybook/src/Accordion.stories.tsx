import {
  Accordion,
  type AccordionProps,
  Button,
  createAccordion,
  Group,
  Stack,
} from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { createMemo, createSignal, Loading } from "solid-js";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { closedPanelDisplay, expectLook } from "#/story-plays.ts";

const meta = {
  component: Accordion,
  argTypes: argTypesOf(Accordion),
  args: { defaultValue: "shipping" },
  render: (args) => (
    <Accordion {...args}>
      <Accordion.Item value="shipping">
        <Accordion.Control>Shipping</Accordion.Control>
        <Accordion.Panel>Shipping panel</Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item value="returns">
        <Accordion.Control>Returns</Accordion.Control>
        <Accordion.Panel>Returns panel</Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item value="warranty">
        <Accordion.Control>Warranty</Accordion.Control>
        <Accordion.Panel>Warranty panel</Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  ),
} satisfies ComponentMeta<typeof Accordion>;

export default meta;

type Story = ComponentStory<typeof meta>;

type Canvas = Parameters<NonNullable<Story["play"]>>[0]["canvas"];

function control(canvas: Canvas, name: string): HTMLElement {
  return canvas.getByRole("button", { name });
}

async function openIs(canvas: Canvas, name: string, open: boolean): Promise<void> {
  await expect(control(canvas, name)).toHaveAttribute("aria-expanded", String(open));
}

function rootCarries(attribute: string, value: string): Story["play"] {
  return async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("[data-accordion]")).toHaveAttribute(attribute, value);
  };
}

function controlsCarry(attribute: string, value: string): Story["play"] {
  return async ({ canvas }) => {
    await expect(control(canvas, "Returns")).toHaveAttribute(attribute, value);
  };
}

function chevronOf(canvas: Canvas, name: string): Element | null {
  return control(canvas, name).querySelector("[data-position]");
}

function headedAt(order: 2 | 3 | 4 | 5 | 6): Story {
  return {
    tags: ["play-fn"],
    args: { order },
    play: async ({ canvas }) => {
      await expect(canvas.getByRole("heading", { level: order, name: "Returns" })).toContainElement(
        control(canvas, "Returns"),
      );
    },
  };
}

export const Configurator: Story = configuratorOf(meta);

function WithAController(props: AccordionProps) {
  const items = createAccordion({ multiple: true, defaultValue: ["shipping"] });
  return (
    <Stack>
      <Group>
        <Button onClick={items.expandAll}>Open all</Button>
        <Button onClick={items.collapseAll}>Close all</Button>
        <Button onClick={() => items.toggle("returns")}>Toggle Returns</Button>
      </Group>
      <Accordion {...props} controller={items} />
      <p>Open: {items.value().join(", ")}</p>
    </Stack>
  );
}

export const FromOutside: Story = {
  render: (args) => (
    <WithAController {...args}>
      <Accordion.Item value="shipping">
        <Accordion.Control>Shipping</Accordion.Control>
        <Accordion.Panel>Shipping panel</Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item value="returns">
        <Accordion.Control>Returns</Accordion.Control>
        <Accordion.Panel>Returns panel</Accordion.Panel>
      </Accordion.Item>
    </WithAController>
  ),
  play: async ({ canvas }) => {
    const press = (name: string) => userEvent.click(canvas.getByRole("button", { name }));
    await press("Toggle Returns");
    await openIs(canvas, "Returns", true);
    await press("Close all");
    await openIs(canvas, "Shipping", false);
    await press("Open all");
    await openIs(canvas, "Shipping", true);
    await press("Returns");
    await expect(canvas.getByText("Open: shipping")).toBeInTheDocument();
  },
};

export const Default: Story = {
  play: async ({ canvas }) => {
    await openIs(canvas, "Shipping", true);
    await expect(canvas.getByText("Shipping panel")).toBeVisible();
  },
};

export const OneItemOpenAtATime: Story = {
  args: { multiple: false },
  play: async ({ canvas }) => {
    await openIs(canvas, "Shipping", true);
    await userEvent.click(control(canvas, "Returns"));
    await openIs(canvas, "Returns", true);
    await openIs(canvas, "Shipping", false);
  },
};

export const ManyItemsOpen: Story = {
  args: { multiple: true, defaultValue: ["shipping"] },
  play: async ({ canvas }) => {
    await userEvent.click(control(canvas, "Returns"));
    await openIs(canvas, "Returns", true);
    await openIs(canvas, "Shipping", true);
  },
};

export const ControlledByItsValue: Story = {
  args: { value: "returns", onChange: fn() },
  play: async ({ args, canvas }) => {
    await openIs(canvas, "Returns", true);
    await userEvent.click(control(canvas, "Shipping"));
    await expect(args.onChange).toHaveBeenCalledOnce();
    await expect(args.onChange).toHaveBeenCalledWith("shipping");
    await openIs(canvas, "Returns", true);
    await openIs(canvas, "Shipping", false);
  },
};

export const WrapsToTheFirstControl: Story = {
  args: { loop: true },
  play: async ({ canvas }) => {
    await userEvent.click(control(canvas, "Warranty"));
    await userEvent.keyboard("{ArrowDown}");
    await expect(control(canvas, "Shipping")).toHaveFocus();
  },
};

export const StopsAtTheLastControlWithoutLoop: Story = {
  args: { loop: false },
  play: async ({ canvas }) => {
    await userEvent.click(control(canvas, "Warranty"));
    await userEvent.keyboard("{ArrowDown}");
    await expect(control(canvas, "Warranty")).toHaveFocus();
  },
};

export const HomeAndEndReachTheEnds: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(control(canvas, "Returns"));
    await userEvent.keyboard("{End}");
    await expect(control(canvas, "Warranty")).toHaveFocus();
    await userEvent.keyboard("{Home}");
    await expect(control(canvas, "Shipping")).toHaveFocus();
  },
};

export const ClosedByAPressOnTheOpenItem: Story = {
  args: { disableCollapse: false },
  play: async ({ canvas }) => {
    await userEvent.click(control(canvas, "Shipping"));
    await openIs(canvas, "Shipping", false);
  },
};

export const KeepsAnItemOpen: Story = {
  args: { disableCollapse: true },
  play: async ({ canvas }) => {
    await userEvent.click(control(canvas, "Shipping"));
    await openIs(canvas, "Shipping", true);
  },
};

export const ChevronTurnsWhenOpen: Story = {
  args: { disableChevronRotation: false },
  play: async ({ canvas }) => {
    await expect(chevronOf(canvas, "Shipping")).toHaveAttribute("data-rotate");
  },
};

export const ChevronStaysStill: Story = {
  args: { disableChevronRotation: true },
  play: async ({ canvas }) => {
    await expect(chevronOf(canvas, "Shipping")).not.toHaveAttribute("data-rotate");
  },
};

export const ChevronOnTheLeft: Story = {
  args: { chevronPosition: "left" },
  play: controlsCarry("data-chevron-position", "left"),
};

export const ChevronOnTheRight: Story = {
  args: { chevronPosition: "right" },
  play: controlsCarry("data-chevron-position", "right"),
};

export const SizedChevrons: Story = {
  args: { chevronSize: 32, chevronIconSize: 24 },
  play: async ({ canvas }) => {
    const chevron = chevronOf(canvas, "Returns");
    await expect(chevron === null ? "" : getComputedStyle(chevron).width).toBe("32px");
    const icon = chevron?.firstElementChild;
    await expect(icon instanceof HTMLElement ? getComputedStyle(icon).width : "").toBe("24px");
  },
};

export const AnotherChevron: Story = {
  args: { chevron: "+" },
  play: async ({ canvas }) => {
    await expect(chevronOf(canvas, "Returns")).toHaveTextContent("+");
  },
};

export const AButtonBesideAControl: Story = {
  args: { onChange: fn() },
  render: (args) => (
    <Accordion {...args}>
      <Accordion.Item value="shipping">
        <Group gap="xs" wrap="nowrap">
          <Accordion.Control>Shipping</Accordion.Control>
          <Button variant="subtle" flex="none">
            Edit
          </Button>
        </Group>
        <Accordion.Panel>Shipping panel</Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item value="returns">
        <Accordion.Control>Returns</Accordion.Control>
        <Accordion.Panel>Returns panel</Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  ),
  play: async ({ args, canvas }) => {
    await userEvent.click(control(canvas, "Edit"));
    await expect(args.onChange).not.toHaveBeenCalled();
    await openIs(canvas, "Shipping", true);
    const label = canvas.getByText("Edit");
    await expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
    control(canvas, "Shipping").focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(control(canvas, "Returns")).toHaveFocus();
  },
};

export const HeadingLevel2: Story = { ...headedAt(2), play: headedAt(2).play };

export const HeadingLevel3: Story = { ...headedAt(3), play: headedAt(3).play };

export const HeadingLevel4: Story = { ...headedAt(4), play: headedAt(4).play };

export const HeadingLevel5: Story = { ...headedAt(5), play: headedAt(5).play };

export const HeadingLevel6: Story = { ...headedAt(6), play: headedAt(6).play };

export const SlowTransition: Story = {
  args: { transitionDuration: 400 },
  play: async ({ canvas }) => {
    const panel = canvas.getByText("Shipping panel").parentElement;
    await expect(panel === null ? "" : getComputedStyle(panel).transitionDuration).toMatch(
      /^0\.4s/,
    );
  },
};

export const KeepsClosedPanelsMounted: Story = {
  args: { keepMounted: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Returns panel")).not.toBeVisible();
  },
};

export const RemovesClosedPanels: Story = {
  args: { keepMounted: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("Returns panel")).toBeNull();
    await userEvent.click(control(canvas, "Returns"));
    await waitFor(() => expect(canvas.getByText("Returns panel")).toBeVisible());
  },
};

export const ClosedPanelsKeptInActivity: Story = {
  args: { keepMounted: true, keepMountedMode: "activity" },
  play: closedPanelDisplay(""),
};

export const ClosedPanelsKeptByDisplayNone: Story = {
  args: { keepMounted: true, keepMountedMode: "display-none" },
  play: closedPanelDisplay("none"),
};

export const DefaultVariant: Story = {
  args: { variant: "default" },
  play: rootCarries("data-variant", "default"),
};

export const ContainedVariant: Story = {
  args: { variant: "contained" },
  play: rootCarries("data-variant", "contained"),
};

export const FilledVariant: Story = {
  args: { variant: "filled" },
  play: rootCarries("data-variant", "filled"),
};

export const SeparatedVariant: Story = {
  args: { variant: "separated" },
  play: rootCarries("data-variant", "separated"),
};

export const SmallRadius: Story = {
  args: { variant: "contained", radius: "md" },
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector<HTMLElement>("[data-accordion]");
    if (root === null) throw new Error("The story draws no accordion.");
    await expectLook(root, { "border-top-left-radius": "var(--osechi-radius-md)" });
  },
};

const pageLoadTime = 1000;

export const PressedAgainAfterACancel: Story = {
  render: () => {
    const [open, setOpen] = createSignal<string | null>(null);
    const page = createMemo(async () => {
      const shown = open();
      await new Promise((resolve) => setTimeout(resolve, pageLoadTime));
      return shown ?? "home";
    });
    return (
      <>
        <Accordion
          value={open()}
          onChange={(next: string | null) => {
            setOpen(next);
          }}
        >
          <Accordion.Item value="returns">
            <Accordion.Control>Returns</Accordion.Control>
            <Accordion.Panel>Returns panel</Accordion.Panel>
          </Accordion.Item>
        </Accordion>
        <Button onClick={() => setOpen(null)}>Cancel</Button>
        <Loading fallback={<p>Loading the first page</p>}>
          <p>Page: {page()}</p>
        </Loading>
      </>
    );
  },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByText("Page: home")).toBeVisible(), { timeout: 4000 });
    await userEvent.click(control(canvas, "Returns"));
    await userEvent.click(canvas.getByRole("button", { name: "Cancel" }));
    await userEvent.click(control(canvas, "Returns"));
    await waitFor(() => expect(canvas.getByText("Page: returns")).toBeVisible(), { timeout: 4000 });
    await openIs(canvas, "Returns", true);
  },
};
