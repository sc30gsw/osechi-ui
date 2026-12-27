import { type Accessor, createMemo, untrack } from "solid-js";
import { access } from "#/src/internal-access.ts";
import { layoutFor } from "#/src/internal-mask.ts";
import {
  emptyField,
  type MaskField,
  type MaskRules,
  type MaskView,
  viewOfField,
} from "#/src/internal-mask-decisions.ts";
import { createValue } from "#/src/internal-value.ts";
import type { MaskFormatOptions, MaskOptions } from "#/src/types.ts";

export type MaskFieldState = {
  readonly display: Accessor<string>;
  readonly raw: Accessor<string>;
  readonly complete: Accessor<boolean>;
  /** The view of the staged field, by the options that last loaded. */
  readonly shown: () => MaskView;
  readonly rules: () => MaskRules;
  readonly staged: () => MaskField;
  readonly change: (decide: (staged: MaskField) => MaskField) => void;
};

export function createMaskField(options: MaskOptions): MaskFieldState {
  const format = createMemo<MaskFormatOptions>(() => ({
    mask: access(options.mask),
    tokens: access(options.tokens),
    slotChar: access(options.slotChar),
    modify: options.modify,
    transform: options.transform,
  }));
  const liveRules = createMemo<MaskRules>(() => {
    const loaded = format();
    return {
      layoutOf: (raw) => layoutFor(loaded, raw),
      transform: loaded.transform,
      alwaysShowMask: access(options.alwaysShowMask) ?? false,
      showMaskOnFocus: access(options.showMaskOnFocus) ?? true,
      autoClear: access(options.autoClear) ?? false,
    };
  });
  const field = createValue(emptyField);
  const view = createMemo(() => viewOfField(field.get(), liveRules()));
  const staged = () => field.update((current) => current).value;
  const rules = () => {
    const live = untrack(liveRules);
    const { transform } = live;
    return {
      ...live,
      layoutOf: (raw: string) => untrack(() => live.layoutOf(raw)),
      transform: transform && ((char: string) => untrack(() => transform(char))),
    };
  };
  return {
    display: createMemo(() => view().display),
    raw: createMemo(() => view().raw),
    complete: createMemo(() => view().complete),
    shown: () => untrack(() => viewOfField(staged(), liveRules())),
    rules,
    staged,
    change: (decide) => {
      field.update(decide);
    },
  };
}
