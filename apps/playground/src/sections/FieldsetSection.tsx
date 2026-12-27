import { Button, Fieldset, TextInput } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Disabled",
  "Filled",
  "Unstyled",
  "Small corners",
  "Legend",
  "Legend on the border",
] as const;

type Toggle = (typeof toggles)[number];

export function FieldsetSection() {
  const { has, flip } = createToggles<Toggle>(["Legend"]);
  const [sent, setSent] = createSignal("");
  const variant = () => {
    if (has("Unstyled")) return "unstyled";
    return has("Filled") ? "filled" : "default";
  };
  return (
    <section id="fieldset" aria-label="Fieldset">
      <h2>Fieldset</h2>
      <form
        style={{ "max-width": "24rem" }}
        onSubmit={(event) => {
          event.preventDefault();
          setSent([...new FormData(event.currentTarget).keys()].join(" and ") || "nothing");
        }}
      >
        <Fieldset
          ref={refOf("Fieldset")}
          data-testid="fieldset-live"
          legend={has("Legend") ? "Delivery address" : undefined}
          legendPlacement={has("Legend on the border") ? "border" : undefined}
          variant={variant()}
          radius={has("Small corners") ? "md" : undefined}
          disabled={has("Disabled")}
        >
          <TextInput label="Street" name="street" defaultValue="1 Main Street" />
          <TextInput label="City" name="city" defaultValue="Kyoto" mt="md" />
          <Button type="button" mt="md" onClick={() => setSent("looked up")}>
            Look up
          </Button>
        </Fieldset>
        <Button type="submit" mt="md">
          Send
        </Button>
        <p>
          Last press: <output>{sent()}</output>
        </p>
      </form>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(FieldsetSection, 131);
