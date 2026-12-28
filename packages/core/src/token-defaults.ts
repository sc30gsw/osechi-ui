type TokenDeclarations = {
  readonly everyScheme: readonly string[];
  readonly perScheme: readonly string[];
  readonly conditional: Readonly<Record<string, readonly string[]>>;
};

declare const tokenDefaultsWrittenByTheBuild: TokenDeclarations;

export const tokenDefaults = tokenDefaultsWrittenByTheBuild;
