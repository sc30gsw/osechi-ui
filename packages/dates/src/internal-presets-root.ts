type PerPart = Readonly<Record<string, unknown>>;
type Styling = { readonly classes?: PerPart; readonly styles?: PerPart };

type GivenRoot = Styling & { readonly wrappedTheme?: Styling };

const stylingIn = (root: object): GivenRoot => root;

/** The classes and styles an input hands to the picker in it, where the box around the presets has the name of the picker's part. */
export function presetsRootAs(name: string, root: object): object {
  const renamed = ({ presetsRoot, ...parts }: PerPart = {}) => ({ ...parts, [name]: presetsRoot });
  const styling = ({ classes, styles }: Styling = {}) => ({
    classes: renamed(classes),
    styles: renamed(styles),
  });
  return { ...styling(stylingIn(root)), wrappedTheme: styling(stylingIn(root).wrappedTheme) };
}
