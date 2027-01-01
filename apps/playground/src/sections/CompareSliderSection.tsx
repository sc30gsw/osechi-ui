import { Badge, Card, CompareSlider, type CompareSliderProps, Stack, Text } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, namesOf, propsOf, ToggleButtons } from "#/src/toggles.tsx";

const setups = {
  "Up and down": { orientation: "vertical" },
  "Follows the mouse": { changePositionOnHover: true },
  "Without a handle": { withHandle: false },
  "Slides slowly": { transition: 400, keyboardStep: 25 },
  Disabled: { disabled: true },
} as const satisfies Record<string, CompareSliderProps>;

function Hills(props: { readonly season: "spring" | "autumn" }) {
  const isSpring = () => props.season === "spring";
  return (
    <svg
      role="img"
      aria-label={isSpring() ? "The hills in spring" : "The hills in autumn"}
      viewBox="0 0 480 240"
      preserveAspectRatio="xMidYMid slice"
      width="100%"
      height="100%"
      style={{ display: "block" }}
    >
      <path d="M0 0h480v240H0z" fill={isSpring() ? "#bfe3f5" : "#f7d9b0"} />
      <circle cx="370" cy="60" r="28" fill={isSpring() ? "#fff3b0" : "#ff9d5c"} />
      <path d="M0 170 110 80l90 80 80-60 200 120v20H0z" fill={isSpring() ? "#6fae7d" : "#b5652f"} />
      <path d="M0 205q120-50 240-10t240-20v65H0z" fill={isSpring() ? "#3f7f52" : "#7d3f20"} />
    </svg>
  );
}

export function CompareSliderSection() {
  const { has, flip } = createToggles<keyof typeof setups>([]);
  const [position, setPosition] = createSignal(50);
  return (
    <section id="compare-slider" aria-label="CompareSlider">
      <h2>CompareSlider</h2>
      <Stack>
        <Card maw={520}>
          <Stack>
            <CompareSlider
              ref={refOf("CompareSlider")}
              aria-label="Compare spring and autumn"
              h={240}
              before={<Hills season="spring" />}
              after={<Hills season="autumn" />}
              position={position()}
              onPositionChange={(position) => setPosition(position)}
              {...propsOf(setups, has)}
            />
            <Text>Spring: {Math.round(position())}%</Text>
          </Stack>
        </Card>
        <Card maw={520}>
          <CompareSlider
            aria-label="Compare autumn and spring"
            h={160}
            before={<Hills season="autumn" />}
            after={<Hills season="spring" />}
            defaultPosition={30}
            handle={<Badge>Drag</Badge>}
          />
        </Card>
        <ToggleButtons names={namesOf(setups)} has={has} flip={flip} />
      </Stack>
    </section>
  );
}

placeOnPage(CompareSliderSection, 524);
