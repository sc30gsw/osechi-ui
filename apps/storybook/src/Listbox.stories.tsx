import { Listbox, type ListboxProps, Persona, Stack } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const [ume, matsu, take] = ["ume@example.com", "matsu@example.com", "take@example.com"] as const;
const addresses = [ume, matsu, take];

const teams = [
  ume,
  {
    group: "Shared",
    items: [
      { value: "team", label: "The team" },
      { value: "old", label: "The old team", disabled: true },
    ],
  },
];

const meta = {
  component: Listbox,
  argTypes: argTypesOf(Listbox),
  args: { label: "Email", data: addresses, w: 280 },
} satisfies ComponentMeta<typeof Listbox>;

export default meta;

type Story = ComponentStory<typeof meta>;

const option = (name: string) => screen.getByRole("option", { name });
const labels = () => screen.queryAllByRole("option").map(({ textContent }) => textContent);
const isChosen = (name: string, chosen = true) =>
  waitFor(() => expect(option(name)).toHaveAttribute("aria-selected", String(chosen)));

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { defaultValue: ume, onChange: fn() },
  play: async ({ args }) => {
    await userEvent.click(option(take));
    await isChosen(take);
    await isChosen(ume, false);
    await expect(args.onChange).toHaveBeenCalledWith(take);
  },
};

export const Multiple: Story = {
  args: { multiple: true, defaultValue: [ume], onChange: fn() },
  play: async ({ args }) => {
    await userEvent.click(option(take));
    await isChosen(take);
    await isChosen(ume);
    await expect(args.onChange).toHaveBeenCalledWith([ume, take]);
  },
};

export const WithTheKeys: Story = {
  args: { defaultValue: ume },
  play: async () => {
    await userEvent.tab();
    await expect(option(ume)).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(option(matsu)).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await isChosen(matsu);
  },
};

export const Groups: Story = {
  args: { data: teams, defaultValue: "team" },
  play: async () => {
    await expect(screen.getByRole("group", { name: "Shared" })).toBeInTheDocument();
    await expect(option("The old team")).toHaveAttribute("aria-disabled", "true");
  },
};

export const Searchable: Story = {
  args: {
    searchable: true,
    searchPlaceholder: "Find an address",
    nothingFoundMessage: "No address has this text",
    multiple: true,
    defaultValue: [ume],
  },
  play: async ({ canvas }) => {
    const field = canvas.getByRole("searchbox", { name: "Find an address" });
    await userEvent.type(field, "take");
    await waitFor(() => expect(labels()).toEqual([take]));
    await userEvent.click(option(take));
    await userEvent.clear(field);
    await isChosen(ume);
    await isChosen(take);
    await userEvent.type(field, "zzz");
    await expect(await canvas.findByText("No address has this text")).toBeVisible();
  },
};

export const AtMostTwo: Story = {
  args: { multiple: true, maxValues: 2, defaultValue: [ume] },
  play: async () => {
    await userEvent.click(option(take));
    await waitFor(() => expect(option(matsu)).toHaveAttribute("aria-disabled", "true"));
  },
};

export const KeepsOneChosen: Story = {
  args: { allowDeselect: false, defaultValue: ume },
  play: async () => {
    await userEvent.click(option(ume));
    await isChosen(ume);
  },
};

export const HeldByTheApp: Story = {
  args: { value: matsu, onChange: fn() },
  play: async ({ args }) => {
    await userEvent.click(option(take));
    await expect(args.onChange).toHaveBeenCalledWith(take);
    await isChosen(matsu);
  },
};

export const Scrolls: Story = {
  args: {
    data: Array.from({ length: 40 }, (_, at) => `Room ${at + 1}`),
    defaultValue: "Room 30",
    label: "Room",
    maxHeight: 220,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("listbox", { name: "Room" }).offsetHeight).toBe(220);
  },
};

export const TickOnTheRight: Story = {
  args: { checkIconPosition: "right", defaultValue: matsu },
};

export const UnalignedLabels: Story = {
  args: { withAlignedLabels: false, defaultValue: matsu },
};

export const WithoutATick: Story = {
  args: { withCheckIcon: false, defaultValue: matsu },
};

export const OwnOptions: Story = {
  args: {
    defaultValue: ume,
    renderOption: ({ option: { label }, checked }) => (
      <Persona name={label} secondaryText={checked ? "Gets the mail" : "Gets no mail"} />
    ),
  },
};

export const WithMessages: Story = {
  args: {
    description: "Who gets the mail",
    error: "Choose an address",
    required: true,
  },
  play: async ({ canvas }) => {
    const list = canvas.getByRole("listbox", { name: "Email" });
    await expect(list).toHaveAccessibleDescription(/Who gets the mail/);
    await expect(list).toHaveAttribute("aria-invalid", "true");
  },
};

export const Success: Story = {
  args: { success: "This address works", defaultValue: ume },
};

export const Disabled: Story = {
  args: { disabled: true, defaultValue: ume },
  play: async () => {
    await expect(option(take)).toHaveAttribute("aria-disabled", "true");
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true, defaultValue: ume },
  play: async () => {
    await userEvent.click(option(take));
    await isChosen(ume);
  },
};

const sizes = ["xs", "sm", "md", "lg", "xl"] as const;

export const Sizes: Story = {
  render: (args) => (
    <Stack>
      {sizes.map((size) => (
        <Listbox {...(args as ListboxProps)} label={size} size={size} defaultValue={ume} />
      ))}
    </Stack>
  ),
};
