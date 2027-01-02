import * as stylex from "@stylexjs/stylex";
import { Accordion, Button, createTheme, OsechiProvider } from "@osechi/core";
import { createBehaviour, toggle } from "@osechi/core/ui-sdk";
import "@osechi/core/styles.css";

const styles = stylex.create({
  danger: {
    backgroundColor: "oklch(0.58 0.22 20)",
  },
  control: {
    backgroundColor: "oklch(0.45 0.15 300)",
  },
  star: {
    color: "black",
    backgroundColor: {
      default: "oklch(0.95 0.02 90)",
      ":is([aria-pressed='true'])": "oklch(0.85 0.17 90)",
    },
  },
  starOn: {
    backgroundColor: "oklch(0.85 0.17 90)",
  },
  primary: {
    backgroundColor: "var(--osechi-color-primary-6)",
  },
});

const brandSubtree = "data-brand";
const brandTheme = createTheme({ primaryColor: "grape" });

function Star() {
  const behaviour = createBehaviour(toggle, () => ({}));
  return (
    <button {...behaviour.slot("root", { own: () => stylex.attrs(styles.star) })}>Star</button>
  );
}

function StarOnButton() {
  const behaviour = createBehaviour(toggle, () => ({}));
  return (
    <Button {...behaviour.slot("root", { own: () => stylex.attrs(styles.star) })}>
      Star on Button
    </Button>
  );
}

export function App() {
  return (
    <main>
      <h1>Osechi with StyleX</h1>
      <Button>Library default</Button>
      <Button class={stylex.attrs(styles.danger).class}>StyleX class</Button>
      <Star />
      <StarOnButton />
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
      <div data-testid="star reference" {...stylex.attrs(styles.starOn)} />
      <div data-testid="control reference" {...stylex.attrs(styles.control)} />
    </main>
  );
}
