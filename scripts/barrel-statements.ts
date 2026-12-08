export function joinWrappedExports(source: string): string {
  return source.replace(/export \{\n([^}]*)\} from/g, (_, names: string) => {
    const joined = names
      .split("\n")
      .map((line) => line.trim())
      .join(" ")
      .replace(/,$/, "");
    return `export { ${joined} } from`;
  });
}
