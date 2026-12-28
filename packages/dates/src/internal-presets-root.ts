type PerPart = Readonly<Record<string, unknown>>;
type Styling = { readonly classes?: PerPart; readonly styles?: PerPart };

/** The classes and styles an input hands to the picker in it, where the box around the presets has the name of the picker's part. */
export function presetsRootAs(name: string, root: object): object {
  const given: Styling & { readonly wrappedTheme?: Styling } = root;
  const renamed = ({ presetsRoot, ...parts }: PerPart = {}) => ({ ...parts, [name]: presetsRoot });
  const styling = ({ classes, styles }: Styling = {}) => ({
    classes: renamed(classes),
    styles: renamed(styles),
  });
  return { ...styling(given), wrappedTheme: styling(given.wrappedTheme) };
}
