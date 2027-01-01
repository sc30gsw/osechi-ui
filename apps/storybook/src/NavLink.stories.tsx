import { NavLink, type NavLinkProps } from "@osechi/core";
import { createSignal } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: NavLink,
  argTypes: argTypesOf(NavLink),
  args: { label: "Reports" },
} satisfies ComponentMeta<typeof NavLink>;

export default meta;

type Story = ComponentStory<typeof meta>;

const partOf = (element: HTMLElement, part: string) => {
  const found = element.querySelector(`.osechi-NavLink-${part}`);
  if (found === null) throw new Error(`the link has no ${part}`);
  return found;
};

const nested = () => [
  <NavLink href="#monthly" label="Monthly" />,
  <NavLink href="#yearly" label="Yearly" />,
];

const styleOf = (element: Element, pseudo?: string) => getComputedStyle(element, pseudo);

const withLinks = (args: NavLinkProps) => <NavLink {...args}>{nested()}</NavLink>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: {
    href: "#reports",
    active: false,
    disabled: false,
    onClick: fn((event: MouseEvent) => event.preventDefault()),
  },
  play: async ({ args, canvas, userEvent }) => {
    const link = canvas.getByRole("link", { name: "Reports" });
    await expect(link).not.toHaveAttribute("aria-expanded");
    await expect(link).not.toHaveAttribute("data-active");
    await expect(link).not.toHaveAttribute("aria-disabled");
    await userEvent.click(link);
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

export const WithNestedLinks: Story = {
  args: { onChange: fn(), defaultOpened: false, keepMounted: true, withGuideline: false },
  render: withLinks,
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const parent = canvas.getByRole("button", { name: "Reports", expanded: false });
    await expect(canvas.getByText("Monthly")).not.toBeVisible();
    await expect(styleOf(partOf(canvasElement, "children"), "::before").content).toBe("none");
    await userEvent.click(parent);
    await expect(parent).toHaveAttribute("aria-expanded", "true");
    await expect(args.onChange).toHaveBeenLastCalledWith(true);
    await waitFor(() => expect(canvas.getByRole("link", { name: "Monthly" })).toBeVisible());
    await userEvent.keyboard(" ");
    await expect(parent).toHaveAttribute("aria-expanded", "false");
  },
};

export const WithNestedLinksAndAnHref: Story = {
  args: { href: "#reports", defaultOpened: true },
  render: withLinks,
  play: async ({ canvas, userEvent }) => {
    const parent = canvas.getByRole("link", { name: "Reports" });
    await expect(parent).toHaveAttribute("aria-expanded", "true");
    parent.focus();
    await userEvent.keyboard(" ");
    await expect(parent).toHaveAttribute("aria-expanded", "false");
  },
};

export const Controlled: Story = {
  render: (args: NavLinkProps) => {
    const [opened, setOpened] = createSignal(false);
    return (
      <NavLink {...args} opened={opened()} onChange={(next) => setOpened(next)}>
        {nested()}
      </NavLink>
    );
  },
  play: async ({ canvas, userEvent }) => {
    const parent = canvas.getByRole("button", { name: "Reports" });
    await userEvent.click(parent);
    await expect(parent).toHaveAttribute("aria-expanded", "true");
  },
};

export const RemovedWhenClosed: Story = {
  args: { keepMounted: false },
  render: withLinks,
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.queryByText("Monthly")).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Reports" }));
    await waitFor(() => expect(canvas.getByRole("link", { name: "Monthly" })).toBeVisible());
  },
};

export const Described: Story = {
  args: { href: "#reports", description: "Sales and stock" },
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: /Reports/ });
    await expect(partOf(link, "description")).toHaveTextContent("Sales and stock");
  },
};

export const Sections: Story = {
  args: { href: "#reports", leftSection: "L", rightSection: "R" },
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: /Reports/ });
    await expect(partOf(link, "section")).toHaveTextContent("L");
    await expect(link).toHaveTextContent(/R$/);
  },
};

const everyVariant = everyValueOf(meta, "variant", {
  args: { href: "#reports", active: true, leftSection: "L" },
});
export const EveryVariant: Story = { ...everyVariant, play: everyVariant.play };

const everyActive = everyValueOf(meta, "active", { args: { href: "#reports" } });
export const EveryActive: Story = { ...everyActive, play: everyActive.play };

const everyDisabled = everyValueOf(meta, "disabled", { args: { href: "#reports" } });
export const EveryDisabled: Story = { ...everyDisabled, play: everyDisabled.play };

export const AsAButton: Story = {
  render: () => <NavLink component="button" label="Reports" />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Reports" })).toBeVisible();
  },
};

export const RenderedAsALink: Story = {
  render: () => <NavLink label="Reports" renderRoot={(root) => <a {...root} href="#rendered" />} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Reports" })).toHaveAttribute(
      "href",
      "#rendered",
    );
  },
};

export const Active: Story = {
  args: { href: "#reports", active: true, variant: "light" },
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Reports" });
    await expect(link).toHaveAttribute("data-active");
    await expect(link).toHaveAttribute("data-variant", "light");
  },
};

export const Subtle: Story = {
  args: { href: "#reports", active: true, variant: "subtle" },
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Reports" });
    await expect(link).toHaveAttribute("data-variant", "subtle");
  },
};

export const Disabled: Story = {
  args: { href: "#reports", disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Reports").closest("a")).toHaveAttribute("aria-disabled", "true");
  },
};

const longLabel = "Reports about every order, every guest and every box of the year";

export const OneLine: Story = {
  args: { href: "#reports", label: longLabel, noWrap: true, w: 240 },
  play: async ({ canvas }) => {
    const { offsetHeight, scrollHeight } = canvas.getByRole("link");
    await expect([offsetHeight, scrollHeight]).toEqual([36, 36]);
  },
};

export const ManyLines: Story = {
  args: { href: "#reports", label: longLabel, noWrap: false, w: 240 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link").offsetHeight).toBeGreaterThan(50);
  },
};

const everyNoWrap = everyValueOf(meta, "noWrap", {
  args: { href: "#reports", label: longLabel, description: longLabel, w: 240 },
});
export const EveryNoWrap: Story = { ...everyNoWrap, play: everyNoWrap.play };

const steps = ["xs", "sm", "md", "lg", "xl"] as const;

export const Sizes: Story = {
  render: () => (
    <div>
      {steps.map((size) => (
        <NavLink label={size} size={size} description="Sales" defaultOpened>
          <NavLink href="#monthly" label="Monthly" size={size} />
        </NavLink>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const heights = steps.map(
      (size) => canvas.getByRole("button", { name: new RegExp(`^${size}`) }).offsetHeight,
    );
    await expect(heights).toEqual([...heights].sort((one, other) => one - other));
    await expect(new Set(heights).size).toBe(steps.length);
  },
};

export const Radii: Story = {
  render: () => (
    <div>
      {steps.map((radius) => (
        <NavLink active href="#reports" label={radius} radius={radius} />
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "xs" });
    await expect(styleOf(link).borderTopLeftRadius).toBe("2px");
  },
};

export const Rail: Story = {
  args: { variant: "rail", color: "red", withGuideline: true, defaultOpened: true },
  render: (args: NavLinkProps) => (
    <NavLink {...args}>
      <NavLink active href="#monthly" label="Monthly" variant="rail" color="rgb(1, 119, 60)" />
      <NavLink href="#yearly" label="Yearly" variant="rail" />
    </NavLink>
  ),
  play: async ({ canvas }) => {
    const bar = (name: string) => styleOf(canvas.getByRole("link", { name }), "::before");
    await expect([bar("Monthly").content, bar("Yearly").content]).toEqual(['""', "none"]);
    await expect(bar("Monthly").backgroundColor).toBe("rgb(1, 119, 60)");
  },
};

export const Guideline: Story = {
  args: { withGuideline: true, defaultOpened: true },
  render: withLinks,
  play: async ({ canvasElement }) => {
    const line = styleOf(partOf(canvasElement, "children"), "::before");
    await expect([line.content, line.width]).toEqual(['""', "1px"]);
  },
};

export const ChildrenOffset: Story = {
  args: { childrenOffset: 64, defaultOpened: true },
  render: withLinks,
  play: async ({ canvasElement }) => {
    const links = styleOf(partOf(canvasElement, "children"));
    await expect(links.paddingInlineStart).toBe("64px");
  },
};

export const StillChevron: Story = {
  args: { disableRightSectionRotation: true, defaultOpened: true },
  render: withLinks,
  play: async ({ canvas }) => {
    const parent = canvas.getByRole("button", { name: "Reports" });
    await expect(styleOf(partOf(parent, "section")).transform).toBe("none");
  },
};

export const TurningChevron: Story = {
  args: { disableRightSectionRotation: false, defaultOpened: true },
  render: withLinks,
  play: async ({ canvas }) => {
    const parent = canvas.getByRole("button", { name: "Reports" });
    await expect(styleOf(partOf(parent, "section")).transform).not.toBe("none");
  },
};

export const HeldClosed: Story = {
  args: { opened: false, onChange: fn() },
  render: withLinks,
  play: async ({ args, canvas, userEvent }) => {
    const parent = canvas.getByRole("button", { name: "Reports" });
    await userEvent.click(parent);
    await expect(args.onChange).toHaveBeenCalledWith(true);
    await expect(parent).toHaveAttribute("aria-expanded", "false");
  },
};

export const ContrastingText: Story = {
  args: {
    href: "#reports",
    active: true,
    variant: "filled",
    color: "rgb(255, 255, 0)",
    autoContrast: true,
  },
  play: async ({ canvas }) => {
    await expect(styleOf(canvas.getByRole("link", { name: "Reports" })).color).not.toBe(
      "rgb(255, 255, 255)",
    );
  },
};

export const WithoutAutoContrast: Story = {
  args: {
    href: "#reports",
    active: true,
    variant: "filled",
    color: "#767676",
    autoContrast: false,
  },
  play: async ({ canvas }) => {
    await expect(styleOf(canvas.getByRole("link", { name: "Reports" })).color).toBe(
      "rgb(255, 255, 255)",
    );
  },
};
