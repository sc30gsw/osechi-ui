import { Avatar, Group } from "@osechi/core";
import { createSignal, For, Show } from "solid-js";
import { pageHasParameter } from "#/src/page-parameter.ts";
import { refOf } from "#/src/ref-of.ts";
import {
  broken,
  failedEarly,
  portraitOfAda,
  portraitOfGrace,
} from "#/src/sections/avatar-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Broken address",
  "No address",
  "Another person",
  "No name",
  "Colour of the name",
  "Teal",
  "Outline",
  "Large",
  "Small radius",
  "Wide overlap",
  "Everyone",
  "Of twelve",
  "Own counter",
] as const;

type Toggle = (typeof toggles)[number];

const variants = [
  "filled",
  "light",
  "outline",
  "transparent",
  "default",
  "white",
  "gradient",
] as const;

const sizes = ["xs", "sm", "md", "lg", "xl"] as const;

const people = ["John Mol", "Mina Sato", "Omar Diaz", "Lin Wu", "Eve Stone"];

export function AvatarSection() {
  const { has, flip } = createToggles<Toggle>([]);
  const [errors, setErrors] = createSignal(0);
  const name = () => (has("Another person") ? "Grace Hopper" : "Ada Lovelace");
  const src = () => {
    if (has("No address")) return undefined;
    if (has("Broken address")) return broken;
    return has("Another person") ? portraitOfGrace : portraitOfAda;
  };
  const color = () => {
    if (has("Colour of the name")) return "initials";
    return has("Teal") ? "teal" : undefined;
  };
  return (
    <section id="avatar" aria-label="Avatar">
      <h2>Avatar</h2>
      <Avatar
        ref={refOf("Avatar")}
        data-testid="avatar-live"
        mb="md"
        src={src()}
        alt={name()}
        name={has("No name") ? undefined : name()}
        color={color()}
        variant={has("Outline") ? "outline" : undefined}
        size={has("Large") ? 96 : undefined}
        radius={has("Small radius") ? "sm" : undefined}
        imageProps={{ onError: () => setErrors((count) => count + 1) }}
      />
      <p>
        Failed loads: <output>{errors()}</output>
      </p>
      <Avatar.Group
        ref={refOf("AvatarGroup")}
        data-testid="avatar-group"
        mb="md"
        spacing={has("Wide overlap") ? "lg" : undefined}
      >
        <Avatar src={portraitOfAda} alt="Ada Lovelace" />
        <Avatar src={portraitOfGrace} alt="Grace Hopper" />
        <Avatar component="a" href="#avatar" name="Mina Sato" color="initials" />
        <Avatar>+5</Avatar>
      </Avatar.Group>
      <Avatar.Group
        data-testid="avatar-counted"
        mb="md"
        max={has("Everyone") ? undefined : 3}
        total={has("Of twelve") ? 12 : undefined}
        renderOverflow={
          has("Own counter") ? (count) => <Avatar color="teal">{`${count}…`}</Avatar> : undefined
        }
      >
        <For each={people}>{(person) => <Avatar name={person} color="initials" />}</For>
      </Avatar.Group>
      <ToggleButtons names={toggles} has={has} flip={flip} />
      <Group data-testid="avatar-variants" my="md">
        <For each={variants}>
          {(variant) => <Avatar variant={variant} color="blue" name="John Mol" />}
        </For>
        <Avatar variant="gradient" gradient={{ from: "teal", to: "lime" }} name="John Mol" />
        <Avatar variant="filled" color="lime" autoContrast name="John Mol" />
      </Group>
      <Group data-testid="avatar-names" my="md">
        <For each={people}>{(person) => <Avatar name={person} color="initials" />}</For>
      </Group>
      <Group data-testid="avatar-chosen-colours" my="md">
        <For each={people}>
          {(person) => (
            <Avatar name={person} color="initials" allowedInitialsColors={["teal", "grape"]} />
          )}
        </For>
      </Group>
      <Group data-testid="avatar-sizes">
        <For each={sizes}>{(size) => <Avatar size={size} name="John Mol" />}</For>
        <For each={sizes}>{(size) => <Avatar size={size} />}</For>
      </Group>
      <Show when={pageHasParameter(failedEarly)}>
        <p>This picture had failed before the page was hydrated.</p>
        <Avatar data-testid={failedEarly} src={broken} alt="Ada Lovelace" name="Ada Lovelace" />
      </Show>
    </section>
  );
}

placeOnPage(AvatarSection, 512);
