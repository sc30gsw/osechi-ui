import { BroadcastChannelExample } from "#/src/hook-examples/BroadcastChannelExample.tsx";
import { HoldRepeatExample } from "#/src/hook-examples/HoldRepeatExample.tsx";
import { HoldRepeatHandlersExample } from "#/src/hook-examples/HoldRepeatHandlersExample.tsx";
import type { HookExampleSet } from "#/src/hook-examples/HookExamples.tsx";
import { LocalStorageValueExample } from "#/src/hook-examples/LocalStorageValueExample.tsx";
import { SessionStorageValueExample } from "#/src/hook-examples/SessionStorageValueExample.tsx";

export const holdAndShareHooks = {
  createHoldRepeat: HoldRepeatExample,
  createHoldRepeatHandlers: HoldRepeatHandlersExample,
  createBroadcastChannel: BroadcastChannelExample,
  "writeLocalStorageValue and removeLocalStorageValue": LocalStorageValueExample,
  "writeSessionStorageValue and removeSessionStorageValue": SessionStorageValueExample,
} satisfies HookExampleSet;
