import { Button, Menu, type MenuProps } from "@osechi/core";
import type { JSX } from "@solidjs/web";
import { screen } from "storybook/test";
import { drawnIn } from "#/popover-plays.ts";

export const opener = "Edit the file";

export function MenuScene(props: {
  readonly menu?: MenuProps;
  readonly target?: JSX.Element;
  readonly dropdown?: JSX.Element;
  readonly children?: JSX.Element;
}): JSX.Element {
  return (
    <div style={{ padding: "1rem 5rem 18rem", "text-align": "center" }}>
      <Menu {...props.menu}>
        {props.target ?? (
          <Menu.Target>
            <Button>{opener}</Button>
          </Menu.Target>
        )}
        {props.dropdown ?? <Menu.Dropdown data-testid="dropdown">{props.children}</Menu.Dropdown>}
      </Menu>
    </div>
  );
}

export const target = () => screen.getByRole("button", { name: opener });

export const dropdown = () => screen.queryByTestId("dropdown");

export const item = (name: string | RegExp) => screen.getByRole("menuitem", { name });

export const checkItem = (name: string | RegExp) => screen.getByRole("menuitemcheckbox", { name });

export const radioItem = (name: string | RegExp) => screen.getByRole("menuitemradio", { name });

export const aWhile = () => new Promise((resolve) => setTimeout(resolve, 300));

export async function shownDropdown(): Promise<HTMLElement> {
  const found = await screen.findByTestId("dropdown");
  await drawnIn(found);
  return found;
}
