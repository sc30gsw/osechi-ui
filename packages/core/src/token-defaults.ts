type TokenDeclarations = {
  readonly everyScheme: readonly string[];
  readonly perScheme: readonly string[];
};

declare const tokenDefaultsWrittenByTheBuild: TokenDeclarations;

export const tokenDefaults = tokenDefaultsWrittenByTheBuild;
