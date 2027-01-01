import {
  SignatureKind,
  SymbolFlags,
  TypeFlags,
  type Symbol as CheckerSymbol,
  type Type,
  type TypeReference,
} from "typescript/sync";
import type { Shape } from "#/apps/configurator/src/spec.ts";
import * as ts from "#/scripts/syntax/ast.ts";
import {
  declarationsOfSymbol,
  isDefaultLibraryFile,
  isFileOfPackage,
  isPackageFile,
  symbolOf,
  unionMembersOf,
} from "#/scripts/syntax/checker.ts";
import type { Program } from "#/scripts/syntax/program.ts";
import { fileOf, findAncestor } from "#/scripts/syntax/walk.ts";

export type Option = string | number | boolean;

export type Control =
  | { readonly type: "boolean" | "text" | "number" | "object" }
  | { readonly type: "select"; readonly options: readonly Option[] }
  | { readonly type: false };

type MemberKind = "literal" | "suggested" | "text" | "number" | "object" | "function" | "absent";

export type NoOp =
  | { readonly returns: "nothing" | NoOp }
  | { readonly resolves: "nothing" | NoOp }
  | { readonly gives: Option | readonly [] | Readonly<Record<string, never>> }
  | { readonly members: Readonly<Record<string, NoOp>> };

export type Substitute =
  | { readonly kind: "another"; readonly values: readonly Option[] }
  | { readonly kind: "null" }
  | { readonly kind: "no-op"; readonly noOp: NoOp };

type Open = false | "text" | "number" | "text-or-number";

type Entry = {
  readonly literals: readonly (Option | null)[];
  readonly open: Open;
  readonly object: boolean;
};

type InstantiatedAlias = {
  readonly name: string;
  readonly declarations: readonly ts.Node[];
  readonly literalArguments: readonly string[];
};

export type ComponentProp = {
  readonly name: string;
  readonly control: Control;
  readonly literals: readonly Option[];
  readonly open: Open;
  readonly aliases: readonly InstantiatedAlias[];
  readonly type: string;
  readonly required: boolean;
  readonly declaredBy: string;
  readonly declarations: readonly ts.Node[];
  readonly kinds: ReadonlySet<MemberKind>;
  readonly callable: boolean;
  readonly description: string;
  readonly values?: readonly Option[];
  readonly defaultValue?: string;
  readonly substitute?: Substitute;
  readonly entries?: Readonly<Record<string, Entry>>;
  readonly shape?: Shape;
};

type PropsOptions = {
  readonly describe?: (declarations: readonly ts.Node[]) => string;
  readonly defaults?: ReadonlyMap<ts.Node, string>;
};

type Member =
  | { kind: "literal"; value: Option }
  | { kind: "function"; allCallable: boolean }
  | { kind: Exclude<MemberKind, "literal" | "function"> };

type Chosen = { readonly control: Control; readonly values?: readonly Option[] };

const whitespace = /\s+/;
const maxCallbackDepth = 2;
const maxAliasDepth = 4;
const maxShapeDepth = 3;
const literalTypes = TypeFlags.StringLiteral | TypeFlags.NumberLiteral | TypeFlags.BooleanLiteral;
const anything = TypeFlags.Any | TypeFlags.Unknown;
const elementProp = "ref";
const jsxPackages = ["@solidjs"];
const absent = TypeFlags.Undefined | TypeFlags.Null | TypeFlags.Void;
const stringLike = TypeFlags.String | TypeFlags.TemplateLiteral | TypeFlags.StringMapping;

function oncePerType<T>(read: (program: Program, type: Type) => T) {
  const known = new WeakMap<Type, { readonly value: T }>();
  return (program: Program, type: Type): T => {
    const found = known.get(type) ?? { value: read(program, type) };
    known.set(type, found);
    return found.value;
  };
}

function isGeneric(type: Type): boolean {
  if ((type.flags & (TypeFlags.TypeParameter | TypeFlags.Conditional)) !== 0) return true;
  return type.isIntersectionType() && (type.getTypes() ?? []).some(isGeneric);
}

function constrained(program: Program, type: Type): Type {
  if (!isGeneric(type)) return type;
  return program.checker.getBaseConstraintOfType(type) ?? type;
}

function isSuggestion(program: Program, type: Type): boolean {
  const parts = (type.isIntersectionType() ? type.getTypes() : undefined) ?? [];
  return (
    parts.length === 2 &&
    parts.some((part) => (part.flags & TypeFlags.String) !== 0) &&
    parts.some(
      (part) =>
        (part.flags & TypeFlags.Object) !== 0 &&
        program.checker.getPropertiesOfType(part).length === 0 &&
        program.checker.getSignaturesOfType(part, SignatureKind.Call).length === 0,
    )
  );
}

function isStringLike(type: Type): boolean {
  if ((type.flags & stringLike) !== 0) return true;
  return type.isIntersectionType() && (type.getTypes() ?? []).some(isStringLike);
}

const memberOf = oncePerType((program, type): Member[] => {
  const part = constrained(program, type);
  if (part !== type) return unionMembersOf(part).flatMap((member) => memberOf(program, member));
  if ((part.flags & absent) !== 0 || (part.flags & TypeFlags.Never) !== 0) {
    return [{ kind: "absent" }];
  }
  if (part.isStringLiteralType() || part.isNumberLiteralType() || part.isBooleanLiteralType()) {
    return [{ kind: "literal", value: part.value as Option }];
  }
  if (isSuggestion(program, part)) return [{ kind: "suggested" }];
  if (isStringLike(part)) return [{ kind: "text" }];
  if ((part.flags & TypeFlags.Number) !== 0) return [{ kind: "number" }];
  if (isCallable(program, part)) return [{ kind: "function", allCallable: true }];
  if (isRegExp(part)) return [{ kind: "object" }];
  const callables = propertiesCallable(program, part);
  return callables.some(Boolean)
    ? [{ kind: "function", allCallable: callables.every(Boolean) }]
    : [
        holdsFunctions(program, part)
          ? { kind: "function", allCallable: false }
          : { kind: "object" },
      ];
});

function holdsFunctions(program: Program, type: Type): boolean {
  const required = program.checker
    .getPropertiesOfType(type)
    .filter(({ flags }) => (flags & SymbolFlags.Optional) === 0);
  if (required.length === 0) return false;
  return program.checker
    .getTypeOfSymbol(required)
    .some(
      (held) =>
        held !== undefined &&
        (held.flags & TypeFlags.Object) !== 0 &&
        !program.checker.isArrayType(held) &&
        propertiesCallable(program, held).some(Boolean),
    );
}

function isRegExp(type: Type): boolean {
  const symbol = type.getSymbol();
  return (
    symbol?.name === "RegExp" &&
    declarationsOfSymbol(symbol).every((declaration) => isDefaultLibraryFile(fileOf(declaration)))
  );
}

const propertiesCallable = oncePerType((program, type): boolean[] => {
  const properties = program.checker.getPropertiesOfType(type);
  if (properties.length === 0) return [];
  return program.checker
    .getTypeOfSymbol(properties)
    .map((propType) => propType !== undefined && isCallableWhenPresent(program, propType));
});

const isCallableWhenPresent = oncePerType((program, type): boolean =>
  isCallable(program, program.checker.getNonNullableType(type) ?? type),
);

function isCallable(program: Program, type: Type): boolean {
  return program.checker.getSignaturesOfType(type, SignatureKind.Call).length > 0;
}

function takesNothing(type: Type): boolean {
  return unionMembersOf(type).some((member) => (member.flags & (absent | anything)) !== 0);
}

function firstLiteralOf(type: Type): Option | undefined {
  const members = unionMembersOf(type);
  const values = members.flatMap((member) =>
    member.isStringLiteralType() || member.isNumberLiteralType() || member.isBooleanLiteralType()
      ? [member.value as Option]
      : [],
  );
  return values.length === members.length ? values[0] : undefined;
}

function callbackNoOp(program: Program, type: Type, depth: number): NoOp | undefined {
  const present = program.checker.getNonNullableType(type) ?? type;
  const signatures = program.checker.getSignaturesOfType(present, SignatureKind.Call);
  if (signatures.length === 0 || depth > maxCallbackDepth) return undefined;
  const returned = signatures.map((signature) =>
    program.checker.getReturnTypeOfSignature(signature),
  );
  if (returned.every((type) => type !== undefined && takesNothing(type))) {
    return { returns: "nothing" };
  }
  const [only] = returned;
  const inner =
    returned.length === 1 && only !== undefined
      ? returnedNoOp(program, only, depth + 1)
      : undefined;
  return inner === undefined ? undefined : { returns: inner };
}

function mayBeEmpty({ checker }: Program, type: Type): boolean {
  const properties = checker.getPropertiesOfType(type);
  return properties.length === 0
    ? checker.getIndexInfosOfType(type).length > 0
    : (type.flags & (TypeFlags.Object | TypeFlags.Intersection)) !== 0 &&
        properties.every(({ flags }) => (flags & SymbolFlags.Optional) !== 0);
}

function returnedNoOp(program: Program, type: Type, depth: number): NoOp | undefined {
  const awaited = program.checker.getAwaitedType(type);
  if (awaited !== undefined && awaited !== type) {
    const resolves = takesNothing(awaited) ? "nothing" : returnedNoOp(program, awaited, depth);
    return resolves === undefined ? undefined : { resolves };
  }
  if (program.checker.isArrayType(type)) return { gives: [] };
  if ((type.flags & TypeFlags.Number) !== 0) return { gives: 0 };
  if ((type.flags & TypeFlags.String) !== 0) return { gives: "" };
  if (mayBeEmpty(program, type)) return { gives: {} };
  const gives = firstLiteralOf(type);
  return gives === undefined ? callbackNoOp(program, type, depth) : { gives };
}

function noOpOf(program: Program, type: Type): NoOp | undefined {
  const callback = callbackNoOp(program, type, 0);
  if (callback !== undefined) return callback;
  const present = program.checker.getNonNullableType(type) ?? type;
  if (
    unionMembersOf(present).length !== 1 ||
    (present.flags & (TypeFlags.Object | TypeFlags.Intersection)) === 0
  ) {
    return undefined;
  }
  const members: Record<string, NoOp> = {};
  for (const property of program.checker.getPropertiesOfType(present)) {
    const member = program.checker.getTypeOfSymbol(property);
    const noOp = member && callbackNoOp(program, member, 0);
    if (noOp === undefined) return undefined;
    members[property.name] = noOp;
  }
  return Object.keys(members).length === 0 ? undefined : { members };
}

function substituteOf(
  program: Program,
  declared: Type,
  members: readonly Member[],
  values: readonly Option[] | undefined,
): Substitute | undefined {
  if (values !== undefined) return { kind: "another", values };
  if (members.some(({ kind }) => kind === "function")) {
    const noOp = noOpOf(program, declared);
    if (noOp !== undefined) return { kind: "no-op", noOp };
  }
  return unionMembersOf(declared).some((member) => (member.flags & TypeFlags.Null) !== 0)
    ? { kind: "null" }
    : undefined;
}

function oneLine(text: string): string {
  return text.split(whitespace).filter(Boolean).join(" ");
}

function literalsOf(members: readonly Member[]): Option[] {
  return [
    ...new Set(members.flatMap((member) => (member.kind === "literal" ? [member.value] : []))),
  ];
}

function openOf(members: readonly Member[]): Open {
  const text = members.some(({ kind }) => kind === "text" || kind === "suggested");
  const number = members.some(({ kind }) => kind === "number");
  if (text && number) return "text-or-number";
  if (text) return "text";
  return number ? "number" : false;
}

function aliasesOf(type: Type, depth = 0): InstantiatedAlias[] {
  if (depth > maxAliasDepth) return [];
  const alias = type.getAliasSymbol();
  const typeArguments = type.getAliasTypeArguments();
  const own: InstantiatedAlias[] = alias
    ? [
        {
          name: alias.name,
          declarations: declarationsOfSymbol(alias),
          literalArguments: typeArguments.flatMap((argument) =>
            argument.isStringLiteralType() ? [String(argument.value)] : [],
          ),
        },
      ]
    : [];
  const inner = [...typeArguments, ...(type.isUnionType() ? (type.getTypes() ?? []) : [])];
  return [...own, ...inner.flatMap((part) => aliasesOf(part, depth + 1))];
}

function chosenFor(members: readonly Member[]): Chosen {
  const options = members.flatMap((member) => (member.kind === "literal" ? [member.value] : []));
  const has = (...kinds: Member["kind"][]) => members.some(({ kind }) => kinds.includes(kind));
  const closed = options.length > 0 && !has("text", "number");
  const onlyBooleans = options.every((option) => typeof option === "boolean");
  const bothBooleans = options.length === 2 && onlyBooleans;
  if (closed && bothBooleans && !has("suggested")) {
    return { control: { type: "boolean" }, values: options };
  }
  if (closed) {
    const whole = !has("suggested") && options.length > 1;
    return { control: { type: "select", options }, ...(whole ? { values: options } : {}) };
  }
  if (has("suggested", "text")) return { control: { type: "text" } };
  if (has("number")) return { control: { type: "number" } };
  if (has("object")) return { control: { type: "object" } };
  return { control: { type: false } };
}

function entryOf(program: Program, type: Type): Entry | undefined {
  if ((type.flags & anything) !== 0) {
    return { literals: [true, false, null], open: "text-or-number", object: true };
  }
  const parts = unionMembersOf(type);
  const members = parts.flatMap((part) => memberOf(program, part));
  const literals = [
    ...literalsOf(members),
    ...(parts.some((part) => (part.flags & TypeFlags.Null) !== 0) ? [null] : []),
  ];
  const open = openOf(members);
  const object = members.some(({ kind }) => kind === "object");
  return literals.length === 0 && open === false && !object
    ? undefined
    : { literals, open, object };
}

function isPropsOfAnElement(properties: readonly CheckerSymbol[]): boolean {
  return properties.some(
    (property) =>
      property.name === elementProp &&
      declarationsOfSymbol(property).some((declaration) =>
        isFileOfPackage(declaration.getSourceFile().fileName, jsxPackages),
      ),
  );
}

const entriesOf = oncePerType((program, type): Record<string, Entry> | undefined => {
  const { checker } = program;
  const properties = checker.getPropertiesOfType(type);
  if (!isPropsOfAnElement(properties)) return undefined;
  const named = properties.map((property): [string, Type | undefined] => [
    property.name,
    checker.getTypeOfSymbol(property),
  ]);
  const patterned = checker
    .getIndexInfosOfType(type)
    .flatMap(({ keyType, valueType }): [string, Type][] =>
      keyType.isTemplateLiteralType() ? [[keyType.texts.join("*"), valueType]] : [],
    );
  return Object.fromEntries(
    [...named, ...patterned].flatMap(([name, given]) => {
      const entry = given && entryOf(program, given);
      return entry === undefined ? [] : [[name, entry]];
    }),
  );
});

function isPlainData(program: Program, type: Type): boolean {
  const { checker } = program;
  const isOfAPackage = declarationsOfSymbol(type.getSymbol()).some(
    (declaration) =>
      !ts.isMappedTypeNode(declaration) && isPackageFile(declaration.getSourceFile().fileName),
  );
  const holdsMembers =
    checker.getPropertiesOfType(type).length > 0 || checker.getIndexInfosOfType(type).length > 0;
  return !isOfAPackage && !checker.isTupleType(type) && !isCallable(program, type) && holdsMembers;
}

function shapeOfObject(program: Program, type: Type, depth: number): Shape | undefined {
  if (depth === maxShapeDepth) return undefined;
  const { checker } = program;
  if (checker.isArrayType(type)) {
    const [item] = checker.getTypeArguments(type as TypeReference);
    const of = item && shapeOf(program, item, depth + 1);
    return of && { kind: "list", of };
  }
  if (!isPlainData(program, type)) return undefined;
  const properties = checker.getPropertiesOfType(type);
  const required: string[] = [];
  const members: Record<string, Shape> = {};
  for (const property of properties) {
    const declared = checker.getTypeOfSymbol(property);
    const shape = declared && shapeOf(program, declared, depth + 1);
    const isRequired = (property.flags & SymbolFlags.Optional) === 0;
    if (shape !== undefined) members[property.name] = shape;
    else if (isRequired) return undefined;
    if (isRequired) required.push(property.name);
  }
  if (properties.length > 0 && Object.keys(members).length === 0) return undefined;
  const open = checker
    .getIndexInfosOfType(type)
    .find(({ keyType }) => (keyType.flags & TypeFlags.String) !== 0);
  const rest = open && shapeOf(program, open.valueType, depth + 1);
  return { kind: "object", required, members, ...optional("rest", rest) };
}

function literalShapeOf(type: Type): Option | null | undefined {
  if ((type.flags & TypeFlags.Null) !== 0) return null;
  return type.isStringLiteralType() || type.isNumberLiteralType() || type.isBooleanLiteralType()
    ? (type.value as Option)
    : undefined;
}

function openShapeOf(program: Program, type: Type, depth: number): Shape | undefined {
  const isText = (type.flags & (anything | TypeFlags.String)) !== 0 || isSuggestion(program, type);
  if (isText) return { kind: "text" };
  if ((type.flags & TypeFlags.Number) !== 0) return { kind: "number" };
  return (type.flags & (TypeFlags.Object | TypeFlags.Intersection)) === 0
    ? undefined
    : shapeOfObject(program, type, depth);
}

function shapeOf(program: Program, type: Type, depth: number): Shape | undefined {
  const parts = unionMembersOf(constrained(program, type));
  const literals = parts.map(literalShapeOf).filter((literal) => literal !== undefined);
  const open = parts
    .map((part) => openShapeOf(program, part, depth))
    .filter((shape) => shape !== undefined);
  const shapes: Shape[] = literals.length === 0 ? open : [{ kind: "one-of", literals }, ...open];
  return shapes.length > 1 ? { kind: "either", shapes } : shapes[0];
}

const wholeShapeOf = oncePerType((program, type) => shapeOf(program, type, 0));

export function literalTypeAt(program: Program, node: ts.Node): string | undefined {
  const type = program.checker.getTypeAtLocation(node);
  return type && (type.flags & literalTypes) !== 0 ? program.checker.typeToString(type) : undefined;
}

type BrandedValue = {
  readonly name: string;
  readonly literal: string | undefined;
  readonly declarations: readonly ts.Node[];
};

type BrandMembers = { readonly props: string; readonly values: string };

export function brandedValuesAt(
  program: Program,
  node: ts.Node,
  isBrand: (declaration: ts.Node) => boolean,
  members: BrandMembers,
): BrandedValue[] | undefined {
  const { checker } = program;
  const type = checker.getTypeAtLocation(node);
  const brand =
    type &&
    checker.getPropertiesOfType(type).find((member) => declarationsOfSymbol(member).some(isBrand));
  const inner = brand && checker.getTypeOfSymbol(brand);
  const member = (name: string) => {
    const symbol = inner && checker.getPropertyOfType(inner, name);
    return symbol && checker.getTypeOfSymbol(symbol);
  };
  const props = member(members.props);
  const values = member(members.values);
  if (!props || !values) return undefined;
  return checker.getPropertiesOfType(values).map((property) => {
    const value = checker.getTypeOfSymbol(property);
    return {
      name: property.name,
      literal:
        value && (value.flags & literalTypes) !== 0 && "value" in value
          ? JSON.stringify(value.value)
          : undefined,
      declarations: declarationsOfSymbol(checker.getPropertyOfType(props, property.name)),
    };
  });
}

export function nodesOfBrandedType<N extends ts.Node>(
  program: Program,
  nodes: readonly N[],
  isBrand: (declaration: ts.Node) => boolean,
): N[] {
  const { checker } = program;
  const types = nodes.length === 0 ? [] : checker.getTypeAtLocation(nodes);
  const branded = new Map<unknown, boolean>();
  return nodes.filter((_, at) => {
    const type = types[at];
    if (type === undefined) return false;
    const known = branded.get(type.id);
    if (known !== undefined) return known;
    const has = checker
      .getPropertiesOfType(type)
      .some((member) => declarationsOfSymbol(member).some(isBrand));
    branded.set(type.id, has);
    return has;
  });
}

export function ownerName(declaration: ts.Node): string {
  const owner = findAncestor(
    declaration,
    (node) =>
      ts.isTypeAliasDeclaration(node) ||
      ts.isInterfaceDeclaration(node) ||
      ts.isVariableDeclaration(node),
  );
  const name = owner && "name" in owner ? owner.name : undefined;
  return name && ts.isIdentifier(name) ? name.text : "";
}

function propOf(
  program: Program,
  symbol: CheckerSymbol,
  { describe = () => "", defaults = new Map() }: PropsOptions,
): ComponentProp | undefined {
  const declarations = declarationsOfSymbol(symbol).filter(
    (declaration) => !isPackageFile(declaration.getSourceFile().fileName),
  );
  if (declarations.length === 0) return undefined;
  const declared = program.checker.getTypeOfSymbol(symbol);
  if (!declared) return undefined;
  const members = unionMembersOf(declared).flatMap((member) => memberOf(program, member));
  if (members.every((member) => member.kind === "absent")) return undefined;
  const present = program.checker.getNonNullableType(declared) ?? declared;
  const { control, values } = chosenFor(members);
  const defaultValue = declarations.map((declaration) => defaults.get(declaration)).find(Boolean);
  const isObject = control.type === "object";
  const entries = isObject ? entriesOf(program, present) : undefined;
  const shape = isObject && entries === undefined ? wholeShapeOf(program, present) : undefined;
  return {
    name: symbol.name,
    control,
    literals: literalsOf(members),
    open: openOf(members),
    aliases: aliasesOf(declared),
    type: program.checker.typeToString(constrained(program, present)),
    required: (symbol.flags & SymbolFlags.Optional) === 0,
    declaredBy: ownerName(declarations[0]),
    declarations,
    kinds: new Set(members.map(({ kind }) => kind)),
    callable: members.every(
      (member) => member.kind === "absent" || (member.kind === "function" && member.allCallable),
    ),
    description:
      oneLine(program.checker.getDocumentationCommentOfSymbol(symbol)) || describe(declarations),
    ...(values === undefined ? {} : { values }),
    ...(defaultValue === undefined ? {} : { defaultValue }),
    ...optional("substitute", substituteOf(program, declared, members, values)),
    ...optional("entries", entries),
    ...optional("shape", shape),
  };
}

function optional<K extends string, V>(key: K, value: V | undefined): Partial<Record<K, V>> {
  return value === undefined ? {} : ({ [key]: value } as Record<K, V>);
}

export function propsOfComponent(
  program: Program,
  name: ts.Identifier,
  options: PropsOptions = {},
): ComponentProp[] {
  const component = symbolOf(program, name);
  const type = component && program.checker.getTypeOfSymbol(component);
  if (!type) throw new Error(`${name.text}: TypeScript gives no type for this export.`);
  const found = new Map<string, ComponentProp>();
  for (const signature of program.checker.getSignaturesOfType(type, SignatureKind.Call)) {
    const [parameter] = signature.getParameters();
    const props = parameter && program.checker.getTypeOfSymbol(parameter);
    if (!props) continue;
    for (const symbol of program.checker.getPropertiesOfType(props)) {
      if (found.has(symbol.name)) continue;
      const prop = propOf(program, symbol, options);
      if (prop) found.set(prop.name, prop);
    }
  }
  return [...found.values()];
}
