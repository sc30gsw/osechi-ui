import { QRCode, type QRCodeProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const value = "https://example.com/tea";

const meta = {
  component: QRCode,
  argTypes: argTypesOf(QRCode),
  args: { value },
  render: (args: QRCodeProps) => <QRCode {...args} />,
} satisfies ComponentMeta<typeof QRCode>;

export default meta;

type Story = ComponentStory<typeof meta>;

const modulesAcross = (svg: Element) => Number(svg.getAttribute("viewBox")?.split(" ")[2]);

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("img", { name: value })).toBeVisible();
  },
};

export const WithLogo: Story = {
  args: { errorCorrectionLevel: "H", logo: "🍵" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("🍵")).toBeVisible();
  },
};

export const Colored: Story = {
  args: { "aria-label": "Tea shop", color: "blue.9", size: 240 },
  play: async ({ canvas }) => {
    const code = canvas.getByRole("img", { name: "Tea shop" });
    await expect(code.getBoundingClientRect().width).toBe(240);
    await expect(getComputedStyle(code).fill).not.toBe("rgb(0, 0, 0)");
  },
};

export const WithoutMargin: Story = {
  args: { margin: 0 },
  play: async ({ canvas }) => {
    await expect(modulesAcross(canvas.getByRole("img"))).toBe(25);
  },
};

const everyLevel = everyValueOf(meta, "errorCorrectionLevel", {
  observe: {
    name: "the modules",
    of: (container) => [[container.querySelector("path")?.getAttribute("d") ?? "none"]],
  },
});

export const EveryErrorCorrectionLevel: Story = { ...everyLevel, play: everyLevel.play };
