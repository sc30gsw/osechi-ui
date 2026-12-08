export function joinWrappedExports(source: string): string {
  return source.replace(/export \{\n([^}]*)\} from/g, (_, names: string) => {
    const joined = names
      .split("\n")
      .map((line) => line.trim().replace(/,$/, ""))
      .filter((line) => line !== "")
      .join(", ");
    return `export { ${joined} } from`;
  });
}
