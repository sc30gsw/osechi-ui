import {
  Menu,
  Menubar,
  type MenubarDropdownProps,
  type MenubarMenuProps,
  type MenubarProps,
  type MenubarTargetProps,
} from "@osechi/core";
import type { JSX } from "@solidjs/web";
import { expect, screen, waitFor } from "storybook/test";
import { drawnIn } from "#/popover-plays.ts";

export function MenubarScene(props: {
  readonly bar?: MenubarProps;
  readonly menu?: MenubarMenuProps;
  readonly target?: MenubarTargetProps;
  readonly dropdown?: MenubarDropdownProps;
  readonly items?: () => JSX.Element;
}): JSX.Element {
  return (
    <div style={{ padding: "1rem 1rem 14rem" }}>
      <Menubar aria-label="Document" {...props.bar}>
        <Menubar.Menu {...props.menu}>
          <Menubar.Target {...props.target}>{props.target?.children ?? "File"}</Menubar.Target>
          <Menubar.Dropdown data-testid="File list" {...props.dropdown}>
            {props.items?.() ?? (
              <>
                <Menu.Item>New</Menu.Item>
                <Menu.Item>Open</Menu.Item>
                <Menu.Divider />
                <Menu.Item color="red">Delete</Menu.Item>
              </>
            )}
          </Menubar.Dropdown>
        </Menubar.Menu>
        <Menubar.Menu>
          <Menubar.Target>Edit</Menubar.Target>
          <Menubar.Dropdown data-testid="Edit list">
            <Menu.Item>Undo</Menu.Item>
            <Menu.Item>Redo</Menu.Item>
          </Menubar.Dropdown>
        </Menubar.Menu>
        <Menubar.Menu>
          <Menubar.Target>View</Menubar.Target>
          <Menubar.Dropdown data-testid="View list">
            <Menu.Item>Zoom in</Menu.Item>
            <Menu.Item>Zoom out</Menu.Item>
          </Menubar.Dropdown>
        </Menubar.Menu>
      </Menubar>
    </div>
  );
}

export const named = (name: string) => screen.getByRole("menuitem", { name });

export const listOf = (name: string) => screen.queryByTestId(`${name} list`);

export async function shownList(name: string): Promise<HTMLElement> {
  const found = await screen.findByTestId(`${name} list`);
  await drawnIn(found);
  return found;
}

export const isShut = (name: string) => waitFor(() => expect(listOf(name)).toBeNull());

export const isFocused = (name: string) => waitFor(() => expect(named(name)).toHaveFocus());

export const aWhile = () => new Promise((resolve) => setTimeout(resolve, 300));
