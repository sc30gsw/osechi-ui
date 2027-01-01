export function withPlainNewlines(value: string, singleLine: boolean): string {
  const text = value.replaceAll(/\r\n?/g, "\n");
  return singleLine ? text.replaceAll("\n", " ") : text;
}
