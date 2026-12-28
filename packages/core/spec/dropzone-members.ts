import { expect } from "vite-plus/test";
import { dropzone, fullScreen } from "#/spec/dropzone-actions.ts";
import { dropzoneReference } from "#/spec/dropzone-reference.ts";
import type { ContractId, Reference } from "#/spec/format.ts";
import { expectStyleProps, layoutStatuses, stylePropCases } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite } from "#/spec/system-props.ts";

const { renderRoot: _renderRoot, ...rest } = layoutStatuses;
const statuses = { ...rest, "static classes": "holds" } as const;

const whole = memberSuite({
  component: "Dropzone",
  id: (area) => `Dropzone.${area}` as ContractId,
  reference: dropzoneReference,
  fixture: (props) => dropzone({ progress: 40, ...props }),
  statuses,
});

const coverId = (area: string) => `Dropzone.full-screen-${area}` as ContractId;

const coverReference = {
  props: [],
  parts: ["root", "dropzone", "inner", "progressWrapper", "progress"],
  variables: ["--dropzone-full-screen-z-index"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const cover = memberSuite({
  component: "DropzoneFullScreen",
  id: coverId,
  control: ".osechi-DropzoneFullScreen-dropzone",
  reference: coverReference,
  fixture: (props) => fullScreen({ progress: 40, ...props }),
  statuses,
});

const ownStyleProps: Readonly<Record<string, readonly (typeof stylePropCases)[number][]>> = {
  "style-props.colors": stylePropCases.filter(([prop]) => prop === "c" || prop === "bg"),
  "style-props.paddings": stylePropCases
    .filter(([, , properties]) => properties.every((property) => property.startsWith("padding")))
    .map(([prop, value, properties, computed]) =>
      computed === "8px" ? [prop, 18, properties, "18px"] : [prop, value, properties, computed],
    ),
};

const coverStyleProps = Object.entries(ownStyleProps).map(([area, props]): MemberEntry => ({
  id: coverId(area),
  says: `DropzoneFullScreen: ${props.map(([prop]) => prop).join(", ")} each change their properties on the root, which take back their values when the prop is taken away`,
  about: "every part",
  fixture: fullScreen(),
  assert: (rendered) => expectStyleProps(rendered, props),
  status: "holds",
}));

const written = new Set<ContractId>([
  "Dropzone.variant.data",
  coverId("variant.data"),
  ...coverStyleProps.map(({ id }) => id),
]);

const coverOpacity: MemberEntry = {
  id: coverId("style.opacity"),
  says: "DropzoneFullScreen: opacity and style do not show the root while no files are dragged over the page",
  about: "every part",
  fixture: fullScreen({ opacity: 0.5, style: { visibility: "visible", "pointer-events": "auto" } }),
  assert: ({ root }) => {
    const { opacity, visibility, pointerEvents } = getComputedStyle(root);
    expect([opacity, visibility, pointerEvents], "the root").toEqual(["0", "hidden", "none"]);
  },
  status: "holds",
};

export const dropzoneMembers: readonly MemberEntry[] = [
  ...[...whole, ...cover].filter(({ id }) => !written.has(id)),
  ...coverStyleProps,
  coverOpacity,
];
