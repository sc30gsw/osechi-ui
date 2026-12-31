import { Button, CheckIcon, Stack, Switch } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  switchHours,
  switchHoursSent,
  switchLooks,
  switchNames,
  switchSectionId,
  switchTitles,
  switchToggles,
  switchTopics,
} from "#/src/sections/switch-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

export function SwitchSection() {
  const { has, flip } = createToggles<(typeof switchToggles)[number]>([]);
  const looks = createToggles<(typeof switchLooks)[number]>([]);
  const [on, setOn] = createSignal(false);
  const [asked, setAsked] = createSignal("nothing");
  const [topics, setTopics] = createSignal<string[]>(["Orders"]);
  return (
    <section id={switchSectionId} aria-label="Switch">
      <h2>Switch</h2>
      <form style={{ "max-width": "24rem" }}>
        <Stack>
          <Switch
            rootRef={refOf("Switch")}
            label={switchNames.live}
            description="Uses the network of the house"
            checked={on()}
            onChange={(event) => {
              setAsked(event.currentTarget.checked ? "on" : "off");
              if (!has("Refuse the change")) setOn(event.currentTarget.checked);
            }}
            readOnly={has("Make it read-only")}
            disabled={has("Turn it off")}
            error={has("Show its error") ? "The network is out of reach" : undefined}
            labelPosition={has("Put its label at the left") ? "left" : "right"}
            withThumbIndicator={has("Put a dot in the thumb")}
            color={has("Colour it green") ? "green" : undefined}
            size={has("Enlarge it") ? "xl" : "sm"}
          />
          <p>
            Asked for: <output aria-label="Asked for">{asked()}</output>
          </p>
          <Switch
            label={switchNames.own}
            name="sky"
            size="lg"
            onLabel={<b>ON</b>}
            offLabel={<b>OFF</b>}
            defaultChecked
          />
          <Switch label={switchNames.held} checked />
          <Switch.Group
            ref={refOf("SwitchGroup")}
            label={switchNames.group}
            description="In the order you choose them"
            name="topics"
            value={topics()}
            onChange={(next) => setTopics(next)}
            maxSelectedValues={has("Take two topics at most") ? 2 : undefined}
          >
            <Stack>
              <For each={switchTopics}>{(topic) => <Switch label={topic} value={topic} />}</For>
            </Stack>
          </Switch.Group>
          <p>
            Chosen: <output aria-label="Chosen">{topics().join(", ")}</output>
          </p>
          <Button type="reset">Bring the first state back</Button>
        </Stack>
      </form>
      <ToggleButtons names={switchToggles} has={has} flip={flip} />
      <Stack>
        <Switch
          label={switchNames.night}
          defaultChecked
          variant="filled"
          radius={looks.has("Square its corners") ? 0 : undefined}
          size="lg"
          onLabel="ON"
          color={looks.has("Colour it yellow") ? "yellow" : undefined}
          autoContrast={looks.has("Keep its text white") ? false : undefined}
          thumbIcon={looks.has("Put a tick in the thumb") ? <CheckIcon size={10} /> : undefined}
          wrapperProps={{ title: switchTitles.night }}
        />
        <Switch.Group
          id="switch-hours"
          label={switchNames.hours}
          name="hours"
          defaultValue={["Evening"]}
          hiddenInputProps={{ id: switchHoursSent }}
          hiddenInputValuesSeparator=" + "
          size={looks.has("Enlarge the hours") ? "xl" : "sm"}
          readOnly={looks.has("Lock the hours")}
          disabled={looks.has("Turn the hours off")}
          wrapperProps={{ title: switchTitles.hours }}
        >
          <Stack>
            <For each={switchHours}>{(hour) => <Switch label={hour} value={hour} />}</For>
          </Stack>
        </Switch.Group>
      </Stack>
      <ToggleButtons names={switchLooks} has={looks.has} flip={looks.flip} />
    </section>
  );
}

placeOnPage(SwitchSection, 139.5);
