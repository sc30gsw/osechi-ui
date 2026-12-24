import { Link, Text } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  linkSectionId,
  linkToggles,
  type LinkToggle,
  linkUnderlines,
} from "#/src/sections/link-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

export function LinkSection() {
  const { has, flip } = createToggles<LinkToggle>([]);
  const [opened, setOpened] = createSignal(0);
  return (
    <section id={linkSectionId} aria-label="Link">
      <h2>Link</h2>
      <For each={linkUnderlines}>
        {(underline) => (
          <Text>
            A link underlined {underline}:{" "}
            <Link
              href={`#${linkSectionId}`}
              underline={underline}
              data-testid={`link-${underline}`}
            >
              the order guide
            </Link>
            .
          </Text>
        )}
      </For>
      <Text w="16rem" component="div" fw={700}>
        Before you order, read{" "}
        <Link
          ref={refOf("Link")}
          data-testid="link-live"
          href={`#${linkSectionId}`}
          inherit={has("Inherit from the box")}
          size={has("Size xl") ? "xl" : undefined}
          lineClamp={has("Clamp to one line") ? 1 : undefined}
          variant={has("Gradient") ? "gradient" : undefined}
          gradient={{ from: "red", to: "blue", deg: 90 }}
        >
          the guide to the dishes of each box and the day it arrives
        </Link>
      </Text>
      <Text>
        A link that is a button:{" "}
        <Link component="button" type="button" onClick={() => setOpened((count) => count + 1)}>
          Open the guide
        </Link>
        . <span data-testid="link-opened">Opened {opened()} times</span>
      </Text>
      <ToggleButtons names={linkToggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(LinkSection, 13);
