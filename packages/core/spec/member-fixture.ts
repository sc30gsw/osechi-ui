import type { Children, ComponentPath, Fixture, Props } from "#/spec/format.ts";

function fixedOn(name: ComponentPath, children: Children, withProps: Props): Children {
  if (typeof children !== "object") return children;
  return children.map((child) => ({
    ...child,
    ...(child.component === name ? { withProps } : {}),
    ...(child.children === undefined ? {} : { children: fixedOn(name, child.children, withProps) }),
  }));
}

export function onTheMember(name: ComponentPath, { withProps, ...shown }: Fixture): Fixture {
  if (withProps === undefined || shown.children === undefined) return shown;
  return { ...shown, children: fixedOn(name, shown.children, withProps) };
}
