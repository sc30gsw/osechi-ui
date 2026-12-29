import { omit } from "solid-js";

type PerPart = Readonly<Record<string, unknown>>;
type Styling = { readonly classes?: PerPart; readonly styles?: PerPart };

type GivenRoot = Styling & { readonly wrappedTheme?: Styling };

const stylingIn = (root: object): GivenRoot => root;

const renamed = (name: string, given: PerPart = {}) => ({
  ...omit(given, "presetsRoot"),
  [name]: given.presetsRoot,
});

export function presetsRootAs(name: string, root: object): object {
  const styling = ({ classes, styles }: Styling = {}) => ({
    classes: renamed(name, classes),
    styles: renamed(name, styles),
  });
  return { ...styling(stylingIn(root)), wrappedTheme: styling(stylingIn(root).wrappedTheme) };
}

export function attributesOfThePicker(name: string, given: PerPart | undefined): object {
  return omit(renamed(name, given), "root");
}
