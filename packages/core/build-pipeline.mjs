import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { parseSync, transformAsync } from "@babel/core";
import syntaxJsx from "@babel/plugin-syntax-jsx";
import presetTypescript from "@babel/preset-typescript";
import stylexPlugin from "@stylexjs/babel-plugin";
import postcss from "postcss";
import { distSpecifiers, libraryLayout } from "../../scripts/dist-specifiers.ts";
import { isRelative, posix } from "../../scripts/subpath.ts";
import { tokensPerScheme } from "../../scripts/tokens-per-scheme.ts";
import { schemeValues, tokenDefinitions } from "../../scripts/tokens.ts";
import { colorClassPrefix, perScheme } from "#/src/color-table.ts";
import { colorSchemeRules, defaultColorScheme } from "#/src/color-schemes.ts";
import { stableClassPrefix } from "#/src/stable-class.ts";

import { stylePropClassPrefix, variableRules } from "#/src/style-prop-table.ts";
import { scaled, scaleToken } from "#/src/scale.ts";
import { fontSmoothing } from "#/src/font-smoothing.ts";
import {
  behaviourSdkLayer,
  colorSchemeLayer,
  componentLayer,
  extensionLayer,
  extensionVariableLayer,
  hiddenLayer,
  libraryCascadeLayer,
  libraryLayerOrder,
  libraryLayers,
  outerLayerOrder,
  stylePropLayer,
} from "#/src/layers.ts";
import { isVariables } from "#/src/variables.ts";
import { STYLEX_MODULE } from "#/stylex-module.mjs";

export const LIBRARY_CASCADE_LAYER = libraryCascadeLayer;
export const LIBRARY_CLASS_PREFIX = stylePropClassPrefix;
export const LIBRARY_CLASS_PREFIXES = [stylePropClassPrefix, colorClassPrefix];
export const STYLE_PROP_LAYER = stylePropLayer;
export const HIDDEN_LAYER = hiddenLayer;
export const BEHAVIOUR_SDK_LAYER = behaviourSdkLayer;
const LIBRARY_PART_CONDITION = `:where([class^="${stableClassPrefix}"], [class*=" ${stableClassPrefix}"])`;
const HIDDEN_PART_SELECTOR = `[hidden]${LIBRARY_PART_CONDITION}:not([hidden="until-found"])`;
const FONT_SMOOTHING_RULE = `${LIBRARY_PART_CONDITION}{${fontSmoothing.map(({ property, token }) => `${property}:var(${token})`).join(";")}}`;

export const sdkHiddenRuleSource = {
  dependency: "@ui-sdk/core",
  module: "dist/foundation/platform/style.js",
  writer: "enforceHidden",
};

export const VARIABLES_MODULE = /^[A-Z][A-Za-z0-9]*\.variables\.[jt]s$/;

export async function definedVariables(directory) {
  const files = readdirSync(directory)
    .filter((entry) => VARIABLES_MODULE.test(entry))
    .sort();
  const modules = await Promise.all(files.map((file) => import(join(directory, file))));
  return modules.flatMap((module) => Object.values(module).filter(isVariables));
}

export function componentLibraryLayout(packageRoot) {
  return libraryLayout(packageRoot, { ".ts": ".js", ".tsx": ".jsx" });
}

const typesStripped = [presetTypescript];
const jsxKeptInTsx = [{ test: /\.tsx$/, plugins: [syntaxJsx] }];

function withoutStylexImports() {
  return {
    visitor: {
      Program: {
        exit(program) {
          program.scope.crawl();
          program.traverse({
            ImportDeclaration(path) {
              if (path.node.source.value !== STYLEX_MODULE) return;
              const unused = path.node.specifiers.every(
                (specifier) => !path.scope.getBinding(specifier.local.name)?.referenced,
              );
              if (unused) path.remove();
            },
          });
        },
      },
    },
  };
}

function tokenDefaults() {
  const defaults = { everyScheme: [], perScheme: [], conditional: {} };
  for (const [token, { value, conditions }] of Object.entries(tokenDefinitions())) {
    if (Object.keys(conditions).length > 0) {
      for (const [condition, each] of Object.entries({ "@media all": value, ...conditions })) {
        (defaults.conditional[condition] ??= []).push(`${token}:${scaled(each)};`);
      }
      continue;
    }
    const schemes = schemeValues(value);
    if (schemes === undefined) defaults.everyScheme.push(`${token}:${scaled(value)};`);
    else defaults.perScheme.push(`${token}:${perScheme(schemes.light, schemes.dark)};`);
  }
  return defaults;
}

const TOKEN_DEFAULTS_WRITTEN_BY_THE_BUILD = "tokenDefaultsWrittenByTheBuild";

function withTokenDefaults({ types }) {
  return {
    visitor: {
      ReferencedIdentifier(path) {
        if (path.node.name !== TOKEN_DEFAULTS_WRITTEN_BY_THE_BUILD) return;
        path.replaceWith(types.valueToNode(tokenDefaults()));
      },
    },
  };
}

const SOURCE_CONDITION = "osechi-source";
const packageOfSpecifier = /^(?:@[^/]+\/)?[^/]+/;

function manifestIn(packageRoot) {
  return JSON.parse(readFileSync(join(packageRoot, "package.json"), "utf8"));
}

export function linkedSource(packageRoot, specifier) {
  const name = packageOfSpecifier.exec(specifier)[0];
  const linkedRoot = realpathSync(join(packageRoot, "node_modules", name));
  const source =
    manifestIn(linkedRoot).exports[`.${specifier.slice(name.length)}`]?.[SOURCE_CONDITION];
  if (source === undefined) {
    throw new Error(
      `${specifier}: ${name} gives this subpath no "${SOURCE_CONDITION}" file in its exports, so the build cannot read the StyleX values it holds.`,
    );
  }
  return join(linkedRoot, source);
}

function packageRootHolding(file) {
  const directory = dirname(file);
  return existsSync(join(directory, "package.json")) ? directory : packageRootHolding(directory);
}

function canonicalPathOf(file) {
  const packageRoot = packageRootHolding(file);
  return `${manifestIn(packageRoot).name}:${posix(relative(packageRoot, file))}`;
}

function extensionModuleResolution(packageRoot) {
  return {
    type: "custom",
    filePathResolver: (specifier, importer) =>
      isRelative(specifier)
        ? resolve(dirname(importer), specifier.replace(/\.js$/, ".ts"))
        : linkedSource(packageRoot, specifier),
    getCanonicalFilePath: canonicalPathOf,
  };
}

export function extensionNameOf(packageRoot) {
  return manifestIn(packageRoot).name.replace(/^@[^/]+\//, "");
}

export function extensionStylex(packageRoot) {
  return {
    classNamePrefix: `${LIBRARY_CLASS_PREFIX}${extensionNameOf(packageRoot)}-`,
    unstable_moduleResolution: extensionModuleResolution(packageRoot),
  };
}

export function libraryStylex(packageRoot) {
  return {
    classNamePrefix: LIBRARY_CLASS_PREFIX,
    unstable_moduleResolution: { type: "commonJS", rootDir: packageRoot },
  };
}

export async function constantRulesOf(packageRoot, stylex) {
  const { sourceDirectory } = componentLibraryLayout(packageRoot);
  const files = readdirSync(sourceDirectory).filter((entry) => entry.endsWith(".stylex.ts"));
  const compiled = await Promise.all(
    files.map((entry) => {
      const filename = join(sourceDirectory, entry);
      const source = readFileSync(filename, "utf8");
      return compileLibrarySource({ filename, source, packageRoot, stylex });
    }),
  );
  return compiled.flatMap(({ rules }) => rules.filter(([, rule]) => rule.constKey !== undefined));
}

export async function compileLibrarySource({ filename, source, packageRoot, stylex }) {
  const result = await transformAsync(source, {
    filename,
    babelrc: false,
    configFile: false,
    presets: typesStripped,
    overrides: jsxKeptInTsx,
    plugins: [
      distSpecifiers(componentLibraryLayout(packageRoot)),
      [
        stylexPlugin,
        {
          dev: false,
          runtimeInjection: false,
          propertyValidationMode: "throw",
          ...stylex,
        },
      ],
      withoutStylexImports,
      withTokenDefaults,
    ],
  });
  return { code: result.code, rules: result.metadata.stylex ?? [] };
}

function collected(node, pick) {
  if (Array.isArray(node)) return node.flatMap((item) => collected(item, pick));
  if (node === null || typeof node !== "object") return [];
  const picked = pick(node);
  if (picked !== undefined) return [picked];
  return Object.entries(node)
    .filter(([key]) => !["loc", "start", "end", "extra", "comments"].includes(key))
    .flatMap(([, value]) => collected(value, pick));
}

function stringOf(node) {
  if (node.type === "StringLiteral") return node.value;
  if (node.type === "TemplateElement") return node.value.cooked;
  return undefined;
}

function nameOf(node) {
  return node.type === "Identifier" ? node.name : undefined;
}

const hiddenDeclaration = { prop: "display", value: "none", important: true };

function asCss(text) {
  try {
    return postcss.parse(text);
  } catch (error) {
    return error.reason ?? String(error);
  }
}

function hiddenRuleProblem(cssTexts) {
  if (cssTexts.length !== 1) {
    return `${cssTexts.length} pieces of CSS, ${JSON.stringify(cssTexts)}, not one whole rule`;
  }
  const [text] = cssTexts;
  const parsed = asCss(text);
  if (typeof parsed === "string") return `${JSON.stringify(text)}, which does not parse: ${parsed}`;
  const [layer, ...others] = parsed.nodes;
  if (
    others.length > 0 ||
    layer?.type !== "atrule" ||
    layer.name !== "layer" ||
    layer.params !== BEHAVIOUR_SDK_LAYER
  ) {
    return `${JSON.stringify(text)}, which is not one @layer ${BEHAVIOUR_SDK_LAYER} block and nothing else`;
  }
  const [rule, ...otherRules] = layer.nodes ?? [];
  if (otherRules.length > 0 || rule?.type !== "rule") {
    return `${JSON.stringify(text)}, which does not hold exactly one rule in @layer ${BEHAVIOUR_SDK_LAYER}`;
  }
  const declarations = rule.nodes.map(({ type, prop, value, important }) => ({
    type,
    prop,
    value,
    important: important === true,
  }));
  const wanted = [{ type: "decl", ...hiddenDeclaration }];
  if (JSON.stringify(declarations) !== JSON.stringify(wanted)) {
    return `${JSON.stringify(text)}, which declares ${rule.nodes.map((node) => node.toString()).join("; ")}, not only ${hiddenDeclaration.prop}: ${hiddenDeclaration.value} !important`;
  }
  return undefined;
}

export function behaviourSdkHiddenRule(packageRoot) {
  const { dependency, module, writer } = sdkHiddenRuleSource;
  const file = join(realpathSync(join(packageRoot, "node_modules", dependency)), module);
  const parsed = parseSync(readFileSync(file, "utf8"), {
    babelrc: false,
    configFile: false,
    filename: file,
    sourceType: "module",
  });
  const written = parsed.program.body.find(
    (statement) => statement.type === "FunctionDeclaration" && statement.id?.name === writer,
  );
  const read = new Set(collected(written, nameOf));
  const readBindings = parsed.program.body.flatMap((statement) =>
    statement.type === "VariableDeclaration"
      ? statement.declarations.filter(({ id }) => read.has(nameOf(id)))
      : [],
  );
  const cssTexts = collected([written, readBindings], stringOf).filter((text) => /[{}]/.test(text));
  const problem = written
    ? hiddenRuleProblem(cssTexts)
    : `nothing, since the module declares no function of that name`;
  if (problem !== undefined) {
    throw new Error(
      `${file}: ${writer} writes ${problem}. The build copies one closed @layer ${BEHAVIOUR_SDK_LAYER} block that ${writer} writes, holding one rule that declares only ${hiddenDeclaration.prop}: ${hiddenDeclaration.value} !important. Read how this version of ${dependency} keeps a hidden part hidden, and point the build at it.`,
    );
  }
  return cssTexts[0];
}

function scopedToLibraryParts(css) {
  const parsed = postcss.parse(css);
  parsed.walkRules((rule) => {
    rule.selectors = rule.selectors.map((selector) => `${selector}${LIBRARY_PART_CONDITION}`);
  });
  return parsed.toString();
}

function scaledStylesheet(css) {
  const parsed = postcss.parse(css);
  parsed.walkDecls((declaration) => {
    if (declaration.prop !== scaleToken) declaration.value = scaled(declaration.value);
  });
  return parsed.toString();
}

const TAILWIND_COMPONENT_LAYER = "components";
const TAILWIND_LAYERS = ["theme", "base", TAILWIND_COMPONENT_LAYER, "utilities"];

export function tailwindEntry(stylesheet) {
  return `@layer ${TAILWIND_LAYERS.join(", ")};\n@import ${JSON.stringify(`./${stylesheet}`)} layer(${TAILWIND_COMPONENT_LAYER});\n`;
}

export function libraryStylesheet(rules, rulesByLayer, behaviourSdkRules) {
  const { css, tokens } = tokensPerScheme(
    stylexPlugin.processStylexRules(rules, { useLayers: true }),
    defaultColorScheme,
  );
  const written = {
    ...rulesByLayer,
    [componentLayer]: `${FONT_SMOOTHING_RULE}\n${css}`,
    [colorSchemeLayer]: colorSchemeRules(tokens),
    [HIDDEN_LAYER]: `${HIDDEN_PART_SELECTOR}{display:none}`,
  };
  return scaledStylesheet(
    [
      outerLayerOrder,
      scopedToLibraryParts(behaviourSdkRules),
      `@layer ${LIBRARY_CASCADE_LAYER} {`,
      libraryLayerOrder,
      ...libraryLayers.flatMap((layer) =>
        written[layer] === undefined ? [] : [`@layer ${layer} {`, written[layer], "}"],
      ),
      "}",
      "",
    ].join("\n"),
  );
}

export function extensionStylesheet(name, rules, variables) {
  const { css, tokens } = tokensPerScheme(
    stylexPlugin.processStylexRules(rules, { useLayers: true }),
    defaultColorScheme,
  );
  const [token] = tokens.light;
  if (token !== undefined) {
    throw new Error(
      `${token[0]}: an extension declares no value per colour scheme, since the scheme rules sit in the core's stylesheet. Declare the token in packages/core/src/tokens.stylex.ts and read it from there.`,
    );
  }
  return scaledStylesheet(
    [
      outerLayerOrder,
      `@layer ${LIBRARY_CASCADE_LAYER} {`,
      libraryLayerOrder,
      `@layer ${extensionLayer} {`,
      `@layer ${name} {`,
      `@layer ${componentLayer}, ${extensionVariableLayer};`,
      `@layer ${componentLayer} {`,
      css,
      "}",
      `@layer ${extensionVariableLayer} {`,
      variableRules(variables),
      "}",
      "}",
      "}",
      "}",
      "",
    ].join("\n"),
  );
}
