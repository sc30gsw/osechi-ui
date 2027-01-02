import { createRoot } from "solid-js";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";
import { twoSelectedIn } from "#/spec/data-grid-members.ts";

const library = await builtLibraries<LibraryExports>();

export const twoSelected = () => createRoot(() => twoSelectedIn(library));
