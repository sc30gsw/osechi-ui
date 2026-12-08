import * as stylex from "@stylexjs/stylex";
import { Button, createTheme, Disclosure, OsechiProvider } from "@osechi/core";
import "@osechi/core/styles.css";

const styles = stylex.create({
  danger: {
    backgroundColor: "oklch(0.58 0.22 20)",
  },
  summary: {
    backgroundColor: "oklch(0.45 0.15 300)",
  },
  primary: {
    backgroundColor: "var(--osechi-color-primary-6)",
  },
});

const brandSubtree = "data-brand";
const brandTheme = createTheme({ primaryColor: "grape" });

export function App() {
  return (
    <main>
      <h1>Osechi with StyleX</h1>
      <Button>Library default</Button>
      <Button class={stylex.attrs(styles.danger).class}>StyleX class</Button>
      <Disclosure label="Library summary">Content</Disclosure>
      <Disclosure label="StyleX summary" classes={{ summary: stylex.attrs(styles.summary).class }}>
        Content
      </Disclosure>
      <OsechiProvider theme={brandTheme} cssVariablesSelector={`[${brandSubtree}]`}>
        <div {...{ [brandSubtree]: "" }}>
          <Button>Themed by primaryColor</Button>
          <div data-testid="theme reference" {...stylex.attrs(styles.primary)} />
        </div>
      </OsechiProvider>
      <div data-testid="class reference" {...stylex.attrs(styles.danger)} />
      <div data-testid="summary reference" {...stylex.attrs(styles.summary)} />
    </main>
  );
}
