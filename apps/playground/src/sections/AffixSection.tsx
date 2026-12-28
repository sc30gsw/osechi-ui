import { Affix, Box, Button, Transition } from "@osechi/core";
import { createWindowScroll } from "@osechi/primitives";
import { Show } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Pin to the window",
  "Only once scrolled",
  "Halfway down on the left",
  "Under the notice",
  "Clear of the notch",
  "Across the card",
] as const;

type Toggle = (typeof toggles)[number];

const notice = {
  position: "fixed",
  bottom: "0",
  right: "0",
  width: "14rem",
  padding: "1.5rem",
  "z-index": "100",
  background: "#fff3bf",
  color: "#111",
} as const;

export function AffixSection() {
  const { has, flip } = createToggles<Toggle>([]);
  const [scroll, scrollTo] = createWindowScroll();
  return (
    <section id="affix" aria-label="Affix">
      <h2>Affix</h2>
      <ToggleButtons names={toggles} has={has} flip={flip} />
      <p>The card stands in for the window: its Affix keeps to the card's own corner.</p>
      <Box
        data-testid="affix-card"
        h={140}
        p="md"
        style={{ contain: "paint", border: "2px dashed #4a90e2" }}
      >
        Your orders
        <Affix
          ref={refOf("Affix")}
          data-testid="affix-in-card"
          withinPortal={false}
          position={has("Across the card") ? { bottom: 0, left: 0, right: 0 } : undefined}
        >
          <Button fullWidth>Ask us</Button>
        </Affix>
      </Box>
      <Show when={has("Pin to the window")}>
        <div style={{ height: "150vh" }}>A long page. Scroll it: the button stays.</div>
        <aside style={notice} data-testid="affix-notice">
          We are closed on Monday.
        </aside>
        <Affix
          data-testid="affix-in-window"
          portalProps={{ reuseTargetNode: false, id: "affix-portal" }}
          position={
            has("Halfway down on the left") ? { top: "50%", left: "md" } : { bottom: 20, right: 20 }
          }
          withSafeArea={has("Clear of the notch")}
          zIndex={has("Under the notice") ? 1 : undefined}
        >
          <Transition transition="slide-up" mounted={!has("Only once scrolled") || scroll().y > 0}>
            {(style) => (
              <Button style={style()} onClick={() => scrollTo({ y: 0 })}>
                Back to top
              </Button>
            )}
          </Transition>
        </Affix>
      </Show>
    </section>
  );
}

placeOnPage(AffixSection, 101);
