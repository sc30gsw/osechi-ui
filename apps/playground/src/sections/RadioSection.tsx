import { Button, CheckIcon, Group, Radio, RadioIcon, Stack } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  radioBerths,
  radioCities,
  radioLooks,
  radioNames,
  radioSeats,
  radioSectionId,
  radioTitles,
  radioToggles,
  radioWays,
} from "#/src/sections/radio-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

export function RadioSection() {
  const { has, flip } = createToggles<(typeof radioToggles)[number]>([]);
  const looks = createToggles<(typeof radioLooks)[number]>([]);
  const [berth, setBerth] = createSignal<string>(radioBerths[0]);
  const icon = () => (looks.has("Tick them") ? CheckIcon : undefined);
  const iconColor = () => (looks.has("Make the ticks yellow") ? "yellow" : undefined);
  const radius = () => (looks.has("Square them") ? 0 : undefined);
  const size = () => (looks.has("Grow them") ? "xl" : "sm");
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
          <Radio.Group
            id="radio-cities"
            label={radioNames.cards}
            defaultValue="Tokyo"
            wrapperProps={{ title: radioTitles.cards }}
          >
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
      <Stack>
        <Radio
          label={radioNames.table}
          description="For four people"
          defaultChecked
          disabled={looks.has("Disable the seat and the mark")}
          readOnly={looks.has("Lock the seat")}
          error={looks.has("Give the seat an error") ? "The table is taken" : undefined}
          withErrorStyles={!looks.has("Keep the error off its circle")}
          icon={icon()}
          iconColor={iconColor()}
          radius={radius()}
          size={size()}
          wrapperProps={{ title: radioTitles.table }}
        />
        <Group>
          <Radio.Indicator
            role="img"
            aria-label={radioNames.plain}
            checked={!looks.has("Clear the mark")}
            disabled={looks.has("Disable the seat and the mark")}
            icon={icon()}
            iconColor={iconColor()}
            radius={radius()}
            size={size()}
          />
          {radioNames.plain}
        </Group>
        <For each={radioBerths}>
          {(each) => (
            <Radio.Card
              name="berth"
              checked={berth() === each}
              onClick={() => setBerth(each)}
              radius={radius()}
              withBorder={!looks.has("Take the lines off the berths")}
              p="sm"
            >
              <Group>
                <Radio.Indicator />
                {each}
              </Group>
            </Radio.Card>
          )}
        </For>
      </Stack>
      <ToggleButtons names={radioLooks} has={looks.has} flip={looks.flip} />
    </section>
  );
}

placeOnPage(RadioSection, 139);
