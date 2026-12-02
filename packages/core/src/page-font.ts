export const fontFamilyToken = "--solix-font-family";

/** The one declaration the library may write on an element it does not own. An inherited `font-family` keeps the value it took where it was declared, so a theme that sets `fontFamily` writes it again on its own selector. */
export const pageFontFamily = `font-family:var(${fontFamilyToken})`;

export const pageFontRule = `:root{${pageFontFamily}}`;
