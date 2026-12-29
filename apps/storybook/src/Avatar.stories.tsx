import { Avatar, Group } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import { eachVariantNamed } from "#/variant-plays.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const photo =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22160%22%20height%3D%22160%22%3E%3Crect%20width%3D%22160%22%20height%3D%22160%22%20fill%3D%22%23c5f6fa%22%2F%3E%3Cpath%20d%3D%22M28%20160c4-34%2024-50%2052-50s48%2016%2052%2050Z%22%20fill%3D%22%230b7285%22%2F%3E%3Ccircle%20cx%3D%2280%22%20cy%3D%2270%22%20r%3D%2240%22%20fill%3D%22%23862e9c%22%2F%3E%3Ccircle%20cx%3D%2280%22%20cy%3D%2278%22%20r%3D%2229%22%20fill%3D%22%23ffd8a8%22%2F%3E%3Ccircle%20cx%3D%2270%22%20cy%3D%2276%22%20r%3D%223%22%20fill%3D%22%23343a40%22%2F%3E%3Ccircle%20cx%3D%2290%22%20cy%3D%2276%22%20r%3D%223%22%20fill%3D%22%23343a40%22%2F%3E%3Cpath%20d%3D%22M70%2090q10%208%2020%200%22%20fill%3D%22none%22%20stroke%3D%22%23343a40%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%2F%3E%3C%2Fsvg%3E";

const broken = "data:image/png;base64,broken";

/** Give a picture an `alt` that says whose it is. The initials and the icon are not an image for assistive technology: where they are the only sign of a person, write the name beside them. */
const meta = {
  component: Avatar,
  argTypes: argTypesOf(Avatar),
  args: { name: "Ada Lovelace" },
} satisfies ComponentMeta<typeof Avatar>;

export default meta;

type Story = ComponentStory<typeof meta>;

const backgroundOf = (element: Element) => getComputedStyle(element).backgroundColor;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const initials = canvas.getByText("AL");
    await expect(initials.parentElement?.offsetWidth).toBe(40);
    await expect(getComputedStyle(initials).borderTopLeftRadius).toBe("9999px");
  },
};

export const Picture: Story = {
  args: { src: photo, alt: "Ada Lovelace" },
  play: async ({ canvas }) => {
    const picture = canvas.getByRole("img", { name: "Ada Lovelace" });
    await expect(picture).toHaveAttribute("src", photo);
    await expect(canvas.queryByText("AL")).toBeNull();
  },
};

const onError = fn();

export const InitialsAfterAnError: Story = {
  render: () => (
    <Avatar src={broken} alt="Ada Lovelace" name="Ada Lovelace" imageProps={{ onError }} />
  ),
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByText("AL")).toHaveAttribute("title", "Ada Lovelace"));
    await expect(canvas.queryByRole("img")).toBeNull();
    await expect(onError).toHaveBeenCalled();
  },
};

export const Icon: Story = {
  render: () => <Avatar alt="No picture" />,
  play: async ({ canvas }) => {
    const icon = canvas.getByTitle("No picture").querySelector("svg");
    await expect(icon).toHaveAttribute("aria-hidden", "true");
  },
};

export const OwnContent: Story = {
  render: () => <Avatar color="teal">+5</Avatar>,
  play: async ({ canvas }) => {
    await expect(canvas.getByText("+5").parentElement).toHaveAttribute("data-variant", "light");
  },
};

export const ColorOfTheName: Story = {
  render: () => (
    <Group>
      <Avatar name="John Mol" color="initials" />
      <Avatar name="Mina Sato" color="initials" />
      <Avatar name="John Doe" color="initials" />
      <Avatar name="John Doe" color="initials" allowedInitialsColors={["red", "blue"]} />
    </Group>
  ),
  play: async ({ canvas }) => {
    const [first] = canvas.getAllByText("JD");
    await expect(first && backgroundOf(first)).not.toBe(backgroundOf(canvas.getByText("JM")));
  },
};

const everyVariant = everyValueOf(meta, "variant");
export const EveryVariant: Story = {
  ...everyVariant,
  args: { color: "blue" },
  play: everyVariant.play,
};

const namedVariants = eachVariantNamed(
  ["default", "filled", "light", "outline", "transparent", "white"],
  (variant) => <Avatar variant={variant}>{variant}</Avatar>,
);
export const EachVariantIsNamedOnTheRoot: Story = { ...namedVariants, play: namedVariants.play };

export const GivenGradient: Story = {
  args: { variant: "gradient", gradient: { from: "grape", to: "violet", deg: 135 } },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByText("AL")).backgroundImage).toMatch(
      /^linear-gradient\(135deg, /,
    );
  },
};

const givenColour = "oklch(0.45 0.15 260)";

export const AutoContrast: Story = {
  render: () => (
    <Group>
      <Avatar name="Ada Lovelace" variant="filled" color="yellow" autoContrast />
      <Avatar name="John Mol" variant="filled" color={givenColour} autoContrast={false} />
    </Group>
  ),
  play: async ({ canvas }) => {
    const colorOf = (text: string) => getComputedStyle(canvas.getByText(text)).color;
    await expect(colorOf("AL")).not.toBe(colorOf("JM"));
    await expect(colorOf("JM")).toBe("rgb(255, 255, 255)");
  },
};

const lengths = { xs: 24, sm: 32, md: 40, lg: 48, xl: 56 } as const;

export const Sizes: Story = {
  render: () => (
    <Group>
      {Object.keys(lengths).map((size) => (
        <Avatar size={size}>{size}</Avatar>
      ))}
    </Group>
  ),
  play: async ({ canvas }) => {
    for (const [size, length] of Object.entries(lengths)) {
      await expect(canvas.getByText(size).parentElement?.offsetWidth).toBe(length);
    }
  },
};

export const Radius: Story = {
  args: { radius: "md", size: "xl" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByText("AL")).borderTopLeftRadius).toBe("6px");
  },
};

const everyUnstyled = everyValueOf(meta, "unstyled");
export const EveryUnstyled: Story = { ...everyUnstyled, play: everyUnstyled.play };

export const AsALink: Story = {
  render: () => <Avatar component="a" href="#ada" src={photo} alt="Ada Lovelace" />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Ada Lovelace" })).toHaveAttribute(
      "href",
      "#ada",
    );
  },
};

export const RenderedAsAButton: Story = {
  render: () => (
    <Avatar
      name="Ada Lovelace"
      renderRoot={(root) => <button type="button" aria-label="AL, open the profile" {...root} />}
    />
  ),
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "AL, open the profile" });
    await expect(getComputedStyle(button).borderTopStyle).toBe("none");
    await expect(button.offsetWidth).toBe(40);
  },
};
