import { For } from "solid-js";
import { Avatar, Group, Persona, Stack } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { portraitOfAda } from "#/src/sections/avatar-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Picture",
  "Busy",
  "Travelling",
  "Own words",
  "Text before",
  "Text below",
  "Large persona",
  "Badge alone",
  "Square corners",
  "No badge part",
] as const;

type Toggle = (typeof toggles)[number];

const statuses = [
  "available",
  "away",
  "busy",
  "do-not-disturb",
  "offline",
  "out-of-office",
  "blocked",
  "unknown",
] as const;

export function PersonaSection() {
  const { has, flip } = createToggles<Toggle>([]);
  const textPosition = () => {
    if (has("Text before")) return "before";
    return has("Text below") ? "below" : "after";
  };
  return (
    <section id="persona" aria-label="Persona">
      <h2>Persona</h2>
      <Stack align="flex-start">
        <Persona
          ref={refOf("Persona")}
          data-testid="persona-live"
          name="Ada Lovelace"
          secondaryText="Mathematician"
          avatar={has("Picture") ? { src: portraitOfAda } : undefined}
          presence={{
            status: has("Busy") ? "busy" : "available",
            outOfOffice: has("Travelling"),
          }}
          labels={has("Own words") ? { available: "Free to talk" } : undefined}
          presenceOnly={has("Badge alone")}
          size={has("Large persona") ? "xl" : undefined}
          radius={has("Square corners") ? "xs" : undefined}
          textPosition={textPosition()}
        />
        <Persona data-testid="persona-parts" name="Grace Hopper">
          {has("No badge part") ? undefined : (
            <Persona.Presence
              ref={refOf("PersonaPresence")}
              presence="away"
              labels={{ away: "Back at noon" }}
            />
          )}
          <Persona.Text ref={refOf("PersonaText")}>Grace Hopper</Persona.Text>
          <Persona.Avatar ref={refOf("PersonaAvatar")} />
          <Persona.Text level={2}>Rear admiral</Persona.Text>
        </Persona>
        <Persona
          data-testid="persona-link"
          component="a"
          href="#persona"
          name="Mina Sato"
          secondaryText="Opens her page"
          presence="busy"
        />
        <Persona
          data-testid="persona-lines"
          name="Omar Diaz"
          secondaryText="Night nurse"
          tertiaryText="Ward 4"
          quaternaryText="Back on Monday"
          size="lg"
          textPosition="below"
          textAlignment="center"
        />
        <Persona
          data-testid="persona-badge-alone"
          name="Lena Vogt"
          avatar={<Avatar src={portraitOfAda} name="Lena Vogt" />}
          presence="offline"
          presenceOnly
        />
        <Persona data-testid="persona-team" name="Support team">
          <Persona.Avatar
            alt="The mark of the team"
            name="Support"
            color="teal"
            radius="md"
            size="lg"
          />
          <Persona.Text>Support team</Persona.Text>
        </Persona>
        <ToggleButtons names={toggles} has={has} flip={flip} />
        <Group data-testid="persona-statuses">
          <For each={statuses}>{(status) => <Persona name={status} presence={status} />}</For>
        </Group>
      </Stack>
    </section>
  );
}

placeOnPage(PersonaSection, 513);
