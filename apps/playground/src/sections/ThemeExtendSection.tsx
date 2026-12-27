import { Button, createTheme, Group, IconButton, OsechiProvider } from "@osechi/core";
import { placeOnPage } from "#/src/section-order.ts";

const danger = {
  background: "var(--osechi-color-red-9)",
  hover: "var(--osechi-color-red-8)",
  text: "var(--osechi-color-red-0)",
};

const theme = createTheme({
  components: {
    Button: Button.extend({
      vars: (_theme, { mod, size }) => ({
        root: {
          ...(mod === "danger" && {
            "--button-bg": danger.background,
            "--button-hover": danger.hover,
            "--button-color": danger.text,
          }),
          ...(size === "xxl" && {
            "--button-height": "4rem",
            "--button-padding-x": "2.5rem",
            "--button-fz": "1.5rem",
          }),
        },
      }),
    }),
    IconButton: IconButton.extend({
      vars: (_theme, { mod, size }) => ({
        root: {
          ...(mod === "danger" && {
            "--ai-bg": danger.background,
            "--ai-hover": danger.hover,
            "--ai-color": danger.text,
          }),
          ...(size === "xxl" && { "--ai-size": "4rem" }),
        },
      }),
    }),
  },
});

export function ThemeExtendSection() {
  return (
    <section id="theme-extend" aria-label="Looks and sizes of the app's own">
      <h2>Looks and sizes of the app's own</h2>
      <p>The theme gives Button and IconButton a danger look and an xxl size.</p>
      <OsechiProvider theme={theme} withCssVariables={false}>
        <Group>
          <Button>Keep the order</Button>
          <Button mod="danger">Cancel the order</Button>
          <Button size="xxl">Pay now</Button>
          <Button mod="danger" size="xxl">
            Delete the account
          </Button>
          <IconButton aria-label="Keep the item">✓</IconButton>
          <IconButton mod="danger" aria-label="Remove the item">
            ✕
          </IconButton>
          <IconButton mod="danger" size="xxl" aria-label="Remove every item">
            ✕
          </IconButton>
        </Group>
      </OsechiProvider>
    </section>
  );
}

placeOnPage(ThemeExtendSection, 342);
