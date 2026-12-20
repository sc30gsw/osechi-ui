import { expect, test } from "vite-plus/test";
import { callsOnClose, type ModalCloseReason } from "#/src/modal-states.ts";

const escape: ModalCloseReason = "escape-key";
const closePress: ModalCloseReason = "close-press";

test(
  "Escape calls onClose only while closeOnEscape is on, and a Close press always does",
  { tags: ["rule:restated-model-modal-tied"] },
  () => {
    expect(callsOnClose(escape, false)).toBe(false);
    expect(callsOnClose(escape, true)).toBe(true);
    expect(callsOnClose(closePress, false)).toBe(true);
  },
);
