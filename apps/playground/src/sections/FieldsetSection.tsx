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
  "Two columns",
  "Error on City",
] as const;

type Toggle = (typeof toggles)[number];

const twoColumns = {
  display: "grid",
  maw: "30rem",
  style: { "grid-template-columns": "1fr 1fr", gap: "1rem" },
} as const;

export function FieldsetSection() {
  const { has, flip } = createToggles<Toggle>(["Legend"]);
  const [sent, setSent] = createSignal("");
  const variant = () => {
    if (has("Unstyled")) return "unstyled";
    return has("Filled") ? "filled" : "default";
  };
  const spaceAbove = () => (has("Two columns") ? undefined : "md");
  return (
    <section id="fieldset" aria-label="Fieldset">
      <h2>Fieldset</h2>
      <form
        style={{ "max-width": has("Two columns") ? "34rem" : "24rem" }}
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
          {...(has("Two columns") ? twoColumns : {})}
        >
          <TextInput label="Street" name="street" defaultValue="1 Main Street" />
          <TextInput
            label="City"
            name="city"
            defaultValue="Kyoto"
            error={has("Error on City") ? "We do not deliver to this city yet" : undefined}
            mt={spaceAbove()}
          />
          <Button
            type="button"
            mt={spaceAbove()}
            style={{ "grid-column": "1 / -1" }}
            onClick={() => setSent("looked up")}
          >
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
