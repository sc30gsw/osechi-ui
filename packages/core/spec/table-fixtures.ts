import { unbuilt } from "#/spec/fixtures.ts";
import type { AnyNode, Children, Node, Props } from "#/spec/format.ts";

export const cell = (text: string, props: Props = {}): Node<"TableTd"> =>
  unbuilt("TableTd", props, text);

export const heading = (text: string, props: Props = {}): Node<"TableTh"> =>
  unbuilt("TableTh", props, text);

export const row = (cells: readonly AnyNode[], props: Props = {}): Node<"TableTr"> =>
  unbuilt("TableTr", props, cells);

export const head = (...rows: readonly AnyNode[]): Node<"TableThead"> =>
  unbuilt("TableThead", {}, rows);

export const body = (...rows: readonly AnyNode[]): Node<"TableTbody"> =>
  unbuilt("TableTbody", {}, rows);

export const foot = (...rows: readonly AnyNode[]): Node<"TableTfoot"> =>
  unbuilt("TableTfoot", {}, rows);

export const caption = (text: string): Node<"TableCaption"> => unbuilt("TableCaption", {}, text);

export const table = (props: Props, children?: Children): Node<"Table"> =>
  unbuilt("Table", props, children);

const crops = [
  ["Basil", "60"],
  ["Carrot", "75"],
  ["Mint", "90"],
] as const;

export const cropRows = crops.map((texts) => row(texts.map((text) => cell(text))));

export const garden = (props: Props = {}): Node<"Table"> =>
  table(props, [
    caption("What grows"),
    head(row([heading("Crop"), heading("Days")])),
    body(...cropRows),
    foot(row([heading("Crops"), cell("3")])),
  ]);
