import { omit } from "solid-js";

type PerPart = Readonly<Record<string, unknown>>;
type Resolved = (...drawnWith: readonly unknown[]) => PerPart | undefined;
type Given = PerPart | Resolved;
type Styling = { readonly classes?: Given; readonly styles?: Given };

type GivenRoot = Styling & { readonly wrappedTheme?: Styling };

const stylingIn = (root: object): GivenRoot => root;

const renamed = (name: string, given: PerPart = {}) => ({
  ...omit(given, "presetsRoot"),
  [name]: given.presetsRoot,
});

export function presetsRootAs(name: string, root: object): object {
  const renamedIn =
    (given: Given | undefined): Resolved =>
    (...drawnWith) =>
      renamed(name, typeof given === "function" ? given(...drawnWith) : given);
  const styling = ({ classes, styles }: Styling = {}) => ({
    classes: renamedIn(classes),
    styles: renamedIn(styles),
  });
  return { ...styling(stylingIn(root)), wrappedTheme: styling(stylingIn(root).wrappedTheme) };
}

export function attributesOfThePicker(name: string, given: PerPart | undefined): object {
  return omit(renamed(name, given), "root");
}
