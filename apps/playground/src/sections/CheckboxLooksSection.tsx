import { Button, Checkbox, type CheckboxIconProps, Group, Stack } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";
import {
  checkboxGroupSettings,
  checkboxLooks,
  checkboxLooksNames,
  checkboxLooksSectionId,
  checkboxToppings,
} from "#/src/sections/checkbox-looks-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

function Star(props: CheckboxIconProps) {
  return (
    <svg width={props.width} height={props.height} viewBox="0 0 10 10" aria-hidden="true">
      <path
        fill="currentColor"
        d="M5 .5 6.4 3.6 9.7 3.9 7.2 6.1 8 9.4 5 7.6 2 9.4 2.8 6.1.3 3.9 3.6 3.6Z"
      />
    </svg>
  );
}

function CheckboxLooks() {
  const { has, flip } = createToggles<(typeof checkboxLooks)[number]>([]);
  const [chosen, setChosen] = createSignal<string[]>([checkboxToppings[0]]);
  const every = () => chosen().length === checkboxToppings.length;
  const icon = () => (has("Draw a star") ? Star : undefined);
  const iconColor = () => (has("Make the star yellow") ? "yellow" : undefined);
  const radius = () => (has("Square them") ? 0 : undefined);
  const size = () => (has("Grow them") ? "xl" : "sm");
  return (
    <>
      <Stack>
        <Checkbox
          label={checkboxLooksNames.wrap}
          defaultChecked
          icon={icon()}
          iconColor={iconColor()}
          radius={radius()}
          size={size()}
          error={has("Say the paper is gone") ? "We are out of paper" : undefined}
          withErrorStyles={!has("Keep the error off its box")}
          wrapperProps={{ title: checkboxLooksNames.root }}
        />
        <Group>
          <Checkbox.Indicator
            role="img"
            aria-label={checkboxLooksNames.plain}
            checked={!has("Clear the mark")}
            indeterminate={has("Tick the mark partly")}
            disabled={has("Turn the mark off")}
            icon={icon()}
            iconColor={iconColor()}
            radius={radius()}
            size={size()}
          />
          {checkboxLooksNames.plain}
        </Group>
        <Checkbox.Card
          checked={every()}
          indeterminate={chosen().length > 0 && !every()}
          onChange={(checked) => setChosen(checked ? [...checkboxToppings] : [])}
          radius={radius()}
          withBorder={!has("Take the lines off the cards")}
          p="sm"
        >
          <Group>
            <Checkbox.Indicator />
            {checkboxLooksNames.every}
          </Group>
        </Checkbox.Card>
        <Group>
          <For each={checkboxToppings}>
            {(topping) => (
              <Checkbox
                label={topping}
                checked={chosen().includes(topping)}
                onChange={(event) => {
                  const ticked = event.currentTarget.checked;
                  setChosen((before) =>
                    checkboxToppings.filter((each) =>
                      each === topping ? ticked : before.includes(each),
                    ),
                  );
                }}
              />
            )}
          </For>
        </Group>
        <Checkbox.Card
          defaultChecked
          radius={radius()}
          withBorder={!has("Take the lines off the cards")}
          p="sm"
        >
          <Group>
            <Checkbox.Indicator />
            {checkboxLooksNames.napkins}
          </Group>
        </Checkbox.Card>
      </Stack>
      <ToggleButtons names={checkboxLooks} has={has} flip={flip} />
    </>
  );
}

function CheckboxGroupSettings() {
  const { has, flip } = createToggles<(typeof checkboxGroupSettings)[number]>([]);
  const [sent, setSent] = createSignal("nothing");
  return (
    <>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const toppings = new FormData(event.currentTarget).get("toppings");
          setSent(typeof toppings === "string" ? toppings : "nothing");
        }}
      >
        <Checkbox.Group
          id={checkboxLooksNames.groupId}
          label={checkboxLooksNames.group}
          name="toppings"
          defaultValue={["Basil", "Olives"]}
          disabled={has("Turn the toppings off")}
          readOnly={has("Lock the toppings")}
          size={has("Enlarge the toppings") ? "xl" : "sm"}
          hiddenInputValuesSeparator={has("Join them with a slash") ? " / " : ", "}
          hiddenInputProps={{ id: checkboxLooksNames.hidden }}
          wrapperProps={{ title: checkboxLooksNames.groupRoot }}
        >
          <Group>
            <For each={checkboxToppings}>
              {(topping) => <Checkbox label={`${topping} on top`} value={topping} />}
            </For>
          </Group>
        </Checkbox.Group>
        <Button type="submit">{checkboxLooksNames.send}</Button>
        <p>
          Sent: <output aria-label="Sent">{sent()}</output>
        </p>
      </form>
      <ToggleButtons names={checkboxGroupSettings} has={has} flip={flip} />
    </>
  );
}

export function CheckboxLooksSection() {
  return (
    <section id={checkboxLooksSectionId} aria-label="Checkbox looks">
      <h2>Checkbox looks</h2>
      <CheckboxLooks />
      <CheckboxGroupSettings />
    </section>
  );
}

placeOnPage(CheckboxLooksSection, 138.5);
