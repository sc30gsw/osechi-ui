type TokenDefaults = {
  /** The declarations of the tokens with one value in both schemes. */
  readonly everyScheme: readonly string[];
  /** The declarations of the tokens with a value for each scheme. */
  readonly perScheme: readonly string[];
};

/** The build puts what `tokenDefaults` of `build-pipeline.mjs` reads from `tokens.stylex.ts` in its place. */
declare const builtTokenDefaults: TokenDefaults;

export const tokenDefaults = builtTokenDefaults;
