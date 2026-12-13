import * as stylex from "@stylexjs/stylex";
import { Accordion, Button, createTheme, OsechiProvider } from "@osechi/core";
import "@osechi/core/styles.css";

const styles = stylex.create({
  danger: {
    backgroundColor: "oklch(0.58 0.22 20)",
  },
  control: {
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
      <Accordion>
        <Accordion.Item value="library">
          <Accordion.Control>Library control</Accordion.Control>
          <Accordion.Panel>Content</Accordion.Panel>
        </Accordion.Item>
      </Accordion>
      <Accordion classes={{ control: stylex.attrs(styles.control).class }}>
        <Accordion.Item value="stylex">
          <Accordion.Control>StyleX control</Accordion.Control>
          <Accordion.Panel>Content</Accordion.Panel>
        </Accordion.Item>
      </Accordion>
      <OsechiProvider theme={brandTheme} cssVariablesSelector={`[${brandSubtree}]`}>
        <div {...{ [brandSubtree]: "" }}>
          <Button>Themed by primaryColor</Button>
          <div data-testid="theme reference" {...stylex.attrs(styles.primary)} />
        </div>
      </OsechiProvider>
      <div data-testid="class reference" {...stylex.attrs(styles.danger)} />
      <div data-testid="control reference" {...stylex.attrs(styles.control)} />
    </main>
  );
}
