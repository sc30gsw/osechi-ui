import { type MentionProps, Mentions } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { drawnIn } from "#/popover-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const people = [
  { id: "ume", display: "Ume Sato", role: "Design" },
  { id: "matsu", display: "Matsu Ito", role: "Code" },
  { id: "jose", display: "José Mori", role: "Words" },
];

const meta = {
  component: Mentions.Mention,
  argTypes: argTypesOf(Mentions.Mention),
  args: { data: people },
  render: (args: MentionProps) => (
    <Mentions aria-label="Comment" placeholder="Name a person" name="comment">
      <Mentions.Mention {...args} />
    </Mentions>
  ),
} satisfies ComponentMeta<typeof Mentions.Mention>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

const field = () => screen.getByRole<HTMLTextAreaElement>("textbox");
const options = () => screen.queryAllByRole("option").map((option) => option.textContent);
const suggests = (...names: string[]) => waitFor(() => expect(options()).toEqual(names));
const holds = (text: string) => waitFor(() => expect(field()).toHaveValue(text));
const value = () => document.querySelector<HTMLInputElement>('input[name="comment"]')?.value;
const mark = () => document.querySelector<HTMLElement>(".osechi-Mentions-highlight");
const says = async (text: string) => drawnIn(await screen.findByText(text));
const types = (text: string) => userEvent.type(field(), text);
const chooses = async (text: string, shown: string) => {
  await types(text);
  await waitFor(() => expect(options().length).toBeGreaterThan(0));
  await userEvent.keyboard("{Enter}");
  await holds(shown);
};

export const AnotherTrigger: Story = {
  args: { trigger: "/", withTrigger: false },
  play: async () => {
    await types("@");
    await expect(options()).toEqual([]);
    await types(" /ma");
    await suggests("Matsu Ito");
    await userEvent.keyboard("{Enter}");
    await holds("@ Matsu Ito");
  },
};

export const ShowsTheTrigger: Story = {
  args: { withTrigger: true },
  play: () => chooses("@ume", "@Ume Sato"),
};

export const SpaceAfterIt: Story = {
  args: { appendSpaceOnAdd: true, onAdd: fn() },
  play: async ({ args }) => {
    await chooses("@ume", "Ume Sato ");
    await expect(args.onAdd).toHaveBeenCalledWith({
      id: "ume",
      display: "Ume Sato",
      startPos: 0,
      endPos: 4,
    });
  },
};

export const NoSpaceAfterIt: Story = {
  args: { appendSpaceOnAdd: false },
  play: () => chooses("@ume", "Ume Sato"),
};

export const SpacesInTheQuery: Story = {
  args: { allowSpaceInQuery: true },
  play: async () => {
    await types("@ume sa");
    await suggests("Ume Sato");
  },
};

export const NoSpaceInTheQuery: Story = {
  args: { allowSpaceInQuery: false },
  play: async () => {
    await types("@ume");
    await suggests("Ume Sato");
    await types(" sa");
    await suggests();
  },
};

export const WhateverTheAccents: Story = {
  args: { ignoreAccents: true },
  play: async () => {
    await types("@jose");
    await suggests("José Mori");
  },
};

export const AccentsCount: Story = {
  args: { ignoreAccents: false },
  play: async () => {
    await types("@jose");
    await expect(options()).toEqual([]);
    await userEvent.clear(field());
    await types("@josé");
    await suggests("José Mori");
  },
};

export const StoredInAnotherWay: Story = {
  args: { markup: "<__id__|__display__>", displayTransform: (id, display) => `${display} (${id})` },
  play: async () => {
    await chooses("@ume", "Ume Sato (ume)");
    await expect(value()).toBe("<ume|Ume Sato>");
  },
};

export const OwnLook: Story = {
  args: {
    class: "own-mention",
    style: { "--mentions-highlight-bg": "transparent", "text-decoration-line": "underline" },
  },
  play: async () => {
    await chooses("@ume", "Ume Sato");
    await expect(mark()).toHaveClass("own-mention");
    await expect(mark()).toHaveStyle({ textDecorationLine: "underline" });
  },
};

export const TwoAtMost: Story = {
  args: { maxSuggestions: 2 },
  play: async () => {
    await types("@");
    await suggests("Ume Sato", "Matsu Ito");
  },
};

export const FoundLater: Story = {
  args: {
    data: async (query) => people.filter(({ id }) => id.startsWith(query.toLowerCase())),
    debounceMs: 50,
  },
  play: async () => {
    await types("@m");
    await suggests("Matsu Ito");
  },
};

export const DrawnSuggestions: Story = {
  args: {
    renderSuggestion: ({ item, highlighted }) => (
      <span>
        {item.display} <small>{String(item["role"])}</small>
        {highlighted ? " ←" : ""}
      </span>
    ),
  },
  play: async () => {
    await types("@");
    await suggests("Ume Sato Design ←", "Matsu Ito Code", "José Mori Words");
  },
};

export const NobodyFound: Story = {
  args: { renderEmpty: (query) => `Nobody is called ${query}` },
  play: async () => {
    await types("@zz");
    await says("Nobody is called zz");
  },
};

export const FailedToLoad: Story = {
  args: {
    data: () => Promise.reject(new Error("no answer")),
    renderError: (query, error) =>
      `Could not find ${query}: ${error instanceof Error ? error.message : "unknown"}`,
  },
  play: async () => {
    await types("@um");
    await says("Could not find um: no answer");
  },
};
