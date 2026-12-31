import type { JSX } from "@solidjs/web";
import { type Accessor, children, createUniqueId } from "solid-js";
import { GroupItems, type GroupItemsProps } from "#/src/group-items.tsx";
import {
  inputWrapperDefaults,
  inputWrapperKeys,
  type InputWrapperOwnProps,
  ownWrapperProps,
} from "#/src/input-field-props.ts";
import { InputWrapperContent } from "#/src/input-wrapper-content.tsx";
import type { InputCarriers } from "#/src/input-wrapper-context.ts";
import { given } from "#/src/renders-something.ts";
import type { ScaleValue } from "#/src/style-props.ts";
import { textId } from "#/src/text-id.ts";

type GroupProps = Omit<InputWrapperOwnProps, "required" | "labelElement"> & {
  readonly required: boolean;
  readonly labelElement: "label" | "div";
  readonly id?: unknown;
  readonly size?: ScaleValue<"font-size"> | null;
  readonly variant?: string;
  readonly children?: JSX.Element;
};

type GroupText = "label" | "description" | "error" | "success";

type GroupTexts = { readonly [Text in GroupText]: Accessor<JSX.Element> } & {
  readonly generatedId: string;
  readonly marks: () => { readonly success: boolean; readonly error: boolean };
};

export const groupDefaults = { ...inputWrapperDefaults, labelElement: "div" } as const;

export const groupKeys = [
  ...inputWrapperKeys,
  "children",
  "defaultValue",
  "disabled",
  "id",
  "name",
  "onChange",
  "readOnly",
  "size",
  "value",
  "wrapperProps",
] as const;

export function createGroupTexts(props: Pick<InputWrapperOwnProps, GroupText>): GroupTexts {
  const generatedId = createUniqueId();
  const label = children(() => props.label);
  const description = children(() => props.description);
  const error = children(() => props.error);
  const success = children(() => props.success);
  return {
    generatedId,
    label,
    description,
    error,
    success,
    marks: () => ({ success: given(success()) && !given(error()), error: given(error()) }),
  };
}

type GroupFieldProps = Pick<GroupItemsProps, "role" | "invalid" | "required" | "readOnly"> & {
  readonly group: GroupProps;
  readonly texts: GroupTexts;
  readonly messages: InputCarriers["messages"];
  readonly itemsRef?: GroupItemsProps["ref"];
  readonly children?: JSX.Element;
};

export function GroupField(props: GroupFieldProps): JSX.Element {
  return (
    <InputWrapperContent
      carriers={{ messages: props.messages, field: () => undefined }}
      wrapper={ownWrapperProps(props.group)}
      id={textId(props.group.id)}
      generatedId={props.texts.generatedId}
      label={props.texts.label()}
      description={props.texts.description()}
      error={props.texts.error()}
      success={props.texts.success()}
      withAria
      size={props.group.size}
      variant={props.group.variant}
    >
      <GroupItems
        id={textId(props.group.id)}
        role={props.role}
        invalid={props.invalid}
        required={props.required}
        readOnly={props.readOnly}
        ref={props.itemsRef}
      >
        {props.group.children}
      </GroupItems>
      {props.children}
    </InputWrapperContent>
  );
}
