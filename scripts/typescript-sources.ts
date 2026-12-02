import { buildSources, distSpecifiers, type SourceLayout } from "#/scripts/dist-specifiers.ts";

type Transform = (
  source: string,
  options: object,
) => Promise<{ readonly code?: string | null } | null>;

export function buildTypeScriptSources(
  layout: SourceLayout,
  transform: Transform,
  typeScriptPreset: unknown,
): Promise<void> {
  return buildSources(layout, async (filename, source) => {
    const transformed = await transform(source, {
      filename,
      babelrc: false,
      configFile: false,
      presets: [typeScriptPreset],
      plugins: [distSpecifiers(layout)],
    });
    if (typeof transformed?.code !== "string") {
      throw new Error(`${filename}: Babel gave no code for it.`);
    }
    return transformed.code;
  });
}
