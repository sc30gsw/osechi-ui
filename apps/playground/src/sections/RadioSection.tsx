import { Button, Group, Radio, RadioIcon, Stack } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  radioCities,
  radioNames,
  radioSeats,
  radioSectionId,
  radioToggles,
  radioWays,
} from "#/src/sections/radio-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

export function RadioSection() {
  const { has, flip } = createToggles<(typeof radioToggles)[number]>([]);
  const [way, setWay] = createSignal<string | null>(null);
  const [asked, setAsked] = createSignal("nothing");
  return (
    <section id={radioSectionId} aria-label="Radio">
      <h2>Radio</h2>
      <form style={{ "max-width": "24rem" }}>
        <Stack>
          <Radio.Group
            ref={refOf("RadioGroup")}
            label={radioNames.group}
            description="You can change it later"
            name="way"
            value={way()}
            onChange={(next) => {
              setAsked(next);
              if (!has("Refuse the choice")) setWay(next);
            }}
            readOnly={has("Make it read-only")}
            disabled={has("Turn it off")}
            error={has("Show its error") ? "Choose how to go" : undefined}
            size={has("Enlarge it") ? "xl" : "sm"}
          >
            <Stack>
              <For each={radioWays}>
                {(each, index) => (
                  <Radio
                    rootRef={(element) => {
                      if (index() === 0) refOf("Radio")(element);
                    }}
                    label={each}
                    value={each}
                    labelPosition={has("Put the labels at the left") ? "left" : "right"}
                    variant={has("Outline it") ? "outline" : "filled"}
                  />
                )}
              </For>
            </Stack>
          </Radio.Group>
          <p>
            <RadioIcon size={8} /> Asked for: <output aria-label="Asked for">{asked()}</output>
          </p>
          <fieldset>
            <legend>{radioNames.own}</legend>
            <For each={radioSeats}>
              {(seat, index) => (
                <Radio label={seat} name="seat" value={seat} defaultChecked={index() === 0} />
              )}
            </For>
          </fieldset>
          <Radio label={radioNames.held} checked={false} />
          <Radio.Group label={radioNames.cards} defaultValue="Tokyo">
            <Stack>
              <For each={radioCities}>
                {(city, index) => (
                  <Radio.Card
                    ref={(element) => {
                      if (index() === 0) refOf("RadioCard")(element);
                    }}
                    value={city}
                    disabled={city === "Osaka" && has("Take Osaka away")}
                    p="sm"
                  >
                    <Group>
                      <Radio.Indicator
                        ref={(element) => {
                          if (index() === 0) refOf("RadioIndicator")(element);
                        }}
                      />
                      {city}
                    </Group>
                  </Radio.Card>
                )}
              </For>
            </Stack>
          </Radio.Group>
          <Button type="reset">Bring the first seat back</Button>
        </Stack>
      </form>
      <ToggleButtons names={radioToggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(RadioSection, 139);
