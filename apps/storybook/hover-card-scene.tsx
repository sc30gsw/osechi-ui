import { Button, HoverCard, type HoverCardProps, Link, Text } from "@osechi/core";
import type { JSX } from "@solidjs/web";
import { screen } from "storybook/test";
import { drawnIn, drawnUntil } from "#/popover-plays.ts";

export const opener = "Hana Sato";

export function HoverCardScene(props: {
  readonly card?: HoverCardProps;
  readonly target?: JSX.Element;
  readonly dropdown?: JSX.Element;
}): JSX.Element {
  return (
    <div style={{ padding: "10rem 8rem", "text-align": "center" }}>
      <HoverCard {...props.card}>
        {props.target ?? (
          <HoverCard.Target>
            <Button variant="default">{opener}</Button>
          </HoverCard.Target>
        )}
        {props.dropdown ?? (
          <HoverCard.Dropdown data-testid="dropdown">
            <Text size="sm">Designs the calendar</Text>
            <Link href="#work">See her work</Link>
          </HoverCard.Dropdown>
        )}
      </HoverCard>
    </div>
  );
}

export const target = () => screen.getByRole("button", { name: opener });

export const dropdown = () => screen.queryByTestId("dropdown");

export async function shownCard(): Promise<HTMLElement> {
  const found = await screen.findByTestId("dropdown");
  await drawnIn(found);
  return found;
}

export const isClosed = () =>
  drawnUntil(() => screen.queryAllByTestId("dropdown").length === 0, "the card is still there");

export const aWhile = () => new Promise((resolve) => setTimeout(resolve, 300));
