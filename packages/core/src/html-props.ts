import { colorSchemeAttribute, defaultColorScheme } from "#/src/color-schemes.ts";

/**
 * Spread on `<html>`, it gives a server-rendered page the light scheme until `ColorSchemeScript` writes the visitor's, and a page with scripts off keeps it.
 * @public
 */
export const osechiHtmlProps = { [colorSchemeAttribute]: defaultColorScheme } as const;
