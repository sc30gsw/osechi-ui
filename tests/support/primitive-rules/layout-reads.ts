import { basename } from "node:path";
import {
  calledDeclaration,
  declarationsOf,
  fileOf,
  isDomLibraryFile,
  memberDeclarations,
  nameOf,
  stringsIn,
  ts,
  unwrapped,
} from "#/scripts/syntax.ts";
import type { Home } from "#/tests/support/workspace.ts";
import {
  enclosingFunction,
  type FunctionNode,
  functionsACallRuns,
  functionsItMayBe,
  holderLiterals,
  initializerOf,
  inSource,
  isAssignedTo,
  isFunctionNode,
  membersNamed,
  outermost,
  resolution,
} from "#/tests/support/primitive-rules/held-functions.ts";
import {
  calleeName,
  type Declared,
  exportedFunctions,
  isDeclared,
  isDefaultLibraryDeclarationNamed,
  isInHome,
  type Library,
  located,
  type PrimitiveRule,
  publicModules,
  refersToDomMember,
} from "#/tests/support/primitive-rules/library.ts";
import {
  type Later,
  laterOf,
  listenersRunAtOnce,
  runsNowWhereItIs,
} from "#/tests/support/primitive-rules/runs-later.ts";

export const layoutMembers: readonly string[] = Object.freeze([
  "scrollX",
  "scrollY",
  "pageXOffset",
  "pageYOffset",
  "scrollTop",
  "scrollLeft",
  "scrollWidth",
  "scrollHeight",
  "getBoundingClientRect",
  "getClientRects",
  "offsetTop",
  "offsetLeft",
  "offsetWidth",
  "offsetHeight",
  "offsetParent",
  "clientTop",
  "clientLeft",
  "clientWidth",
  "clientHeight",
  "innerWidth",
  "innerHeight",
  "visualViewport",
  "innerText",
  "outerText",
  "getComputedStyle",
  "computedStyleMap",
  "checkVisibility",
  "getBBox",
  "getCTM",
  "getScreenCTM",
  "elementFromPoint",
  "elementsFromPoint",
  "caretPositionFromPoint",
]);

const descriptorReaders = ["getOwnPropertyDescriptor"];

const followers: readonly Home[] = [
  { file: "internal-scroll.ts" },
  { file: "create-window-scroll.ts" },
  { file: "create-viewport-size.ts" },
];

type LayoutReadExemption = Required<Home> & { reason: string };

const layoutReadExemptions: readonly LayoutReadExemption[] = [
  {
    file: "create-floating-window.ts",
    fn: "firstPosition",
    reason:
      "a window starts where its own styles or its edges put it, which only a layout read gives; from then on the position is the primitive's own state, kept inside the viewport by a ResizeObserver on the element and by every later move, and a change of the viewport's size waits for the next of those",
  },
  {
    file: "tab-stops-in.ts",
    fn: "tabStopsIn",
    reason:
      "it keeps nothing: it tells which elements Tab stops at as the page is at the call, and the caller asks again at the next key",
  },
  {
    file: "create-focus-trap.ts",
    fn: "focusInitially",
    reason:
      "it runs on the next task after the trap turns on and reads the layout once, to pick the element it focuses and to decide whether that element lies outside the viewport, as the browser's own focus does; it keeps neither answer, and a later move of focus reads the layout again",
  },
  {
    file: "create-floating-window.ts",
    fn: "keep",
    reason:
      "it runs when a constraint option or the window's size changes, reads the layout as it is then to bring the position inside, and keeps the position alone; a later move or change of size reads the layout again",
  },
  {
    file: "create-floating-window.ts",
    fn: "move",
    reason:
      "it runs when code calls setPosition, or as the window gets its place for a call made just before, reads the layout as it is then to place the edges it was asked for, and keeps the position alone; a later move or change of size reads the layout again",
  },
  {
    file: "create-move.ts",
    fn: "positionIn",
    reason:
      "it runs only for a position a drag gives, in the frame after a press or a move or at the release, and keeps nothing: the next position reads the element's box again. When the element goes, no position is given",
  },
  {
    file: "create-radial-move.ts",
    fn: "angleOf",
    reason:
      "it runs only for a value a drag gives, inside the listener of a press, a move or a release, and keeps nothing: the next value reads the element's box again. When the element goes, no value is read",
  },
  {
    file: "internal-collapse.ts",
    fn: "measure",
    reason:
      "collapse measures scrollHeight or scrollWidth, and the computed box-sizing and padding that turn it into the size it writes, only inside requestAnimationFrame during a transition and inside transitionend, and does not keep the measurement across later resizes",
  },
  {
    file: "create-scroll-into-view.ts",
    fn: "startScroll",
    reason:
      "a scroll measures its target and what scrolls once, when the app asks for it, and moves by that distance; the next scroll measures again",
  },
  {
    file: "create-scroll-spy.ts",
    fn: "activeAmong",
    reason:
      "the headings are measured when they are read, so that the active one is known before any scroll, and again at each scroll; a layout change that scrolls nothing is documented to need reinitialize",
  },
  {
    file: "create-scroller.ts",
    fn: "follow",
    reason:
      "a drag moves the content from where it is when the button goes down; the next press reads it again",
  },
  {
    file: "create-scroller.ts",
    fn: "isRightToLeft",
    reason:
      "scrollStart and scrollEnd read the element's direction at the call, to turn a side into left or right, and keep no answer; measure reads it at each scroll and each report of an observer, and a change of the direction alone is followed from the next of those",
  },
];

const listenerRegistrars: readonly Declared[] = ["watchEvents", "handleEvent", "listenAsAsked"].map(
  (name) => ({ file: "internal-listener.ts", name }),
);
const registrarsOfSettings = ["listenAsAsked"];
const eventDispatcher = "dispatchEvent";
const focusMoveEvents: readonly string[] = ["focus", "blur", "focusin", "focusout"];
const eventsDispatchedBy: Record<string, readonly string[]> = {
  focus: focusMoveEvents,
  blur: ["blur", "focusout"],
  click: ["click"],
  showPopover: ["beforetoggle"],
  hidePopover: ["beforetoggle"],
  togglePopover: ["beforetoggle"],
  requestSubmit: ["submit"],
};

type Dispatched = { types: readonly string[]; unknown: boolean; parameters: readonly number[] };

const dispatchesNothing: Dispatched = { types: [], unknown: false, parameters: [] };

function runsWhereItStands(later: Later, fn: ts.Node): boolean {
  const outer = outermost(fn);
  const parent = outer.parent;
  if (parent === undefined) return false;
  if (ts.isCallExpression(parent) && parent.expression === outer) return true;
  if (ts.isParameterDeclaration(parent) && parent.initializer === outer) return true;
  return runsNowWhereItIs(later, fn) !== undefined;
}

function nameOfFunction(fn: ts.Node): string {
  const parent = fn.parent;
  if (
    (ts.isArrowFunction(fn) || ts.isFunctionExpression(fn)) &&
    parent !== undefined &&
    ts.isVariableDeclaration(parent)
  ) {
    return nameOf(parent);
  }
  return nameOf(fn);
}

function exemptionOf(
  fn: ts.Node,
  exemptions: readonly LayoutReadExemption[],
): LayoutReadExemption | undefined {
  const file = basename(fileOf(fn));
  const name = nameOfFunction(fn);
  return exemptions.find((exemption) => exemption.file === file && exemption.fn === name);
}

function readsDescriptorOfALayoutMember(library: Library, node: ts.Node): boolean {
  if (!ts.isCallExpression(node)) return false;
  const reader = declarationsOf(library.compiled, calleeName(node.expression));
  return (
    reader.some((declaration) =>
      isDefaultLibraryDeclarationNamed(declaration, descriptorReaders),
    ) && stringsIn(library.compiled, node.arguments[1]).some((name) => layoutMembers.includes(name))
  );
}

function readsLayout(library: Library, node: ts.Node): boolean {
  return (
    refersToDomMember(library, node, (declaration) =>
      layoutMembers.includes(nameOf(declaration)),
    ) || readsDescriptorOfALayoutMember(library, node)
  );
}

type Walk = {
  library: Library;
  later: Later;
  exemptions: readonly LayoutReadExemption[];
  reads: Set<ts.Node>;
  readsOfExemptions: Map<LayoutReadExemption, Set<ts.Node>>;
  visited: Map<FunctionNode, Set<LayoutReadExemption | undefined>>;
  dispatches: Map<FunctionNode, Dispatched>;
  registrations: Map<FunctionNode, Registration[]>;
  calls: Map<ts.CallExpression, FunctionNode[]>;
  domMethods: Map<ts.CallExpression, string | undefined>;
};

function functionsRunBy(walk: Walk, call: ts.CallExpression): FunctionNode[] {
  const known = walk.calls.get(call);
  if (known !== undefined) return known;
  const called = functionsACallRuns(resolution(walk.library), call);
  walk.calls.set(call, called);
  return called;
}

function runFunction(walk: Walk, fn: FunctionNode, under: LayoutReadExemption | undefined): void {
  const exemption = under ?? exemptionOf(fn, walk.exemptions);
  const ran = walk.visited.get(fn) ?? new Set();
  if (ran.has(exemption)) return;
  walk.visited.set(fn, ran.add(exemption));
  if (exemption && !walk.readsOfExemptions.has(exemption)) {
    walk.readsOfExemptions.set(exemption, new Set());
  }
  for (const parameter of fn.parameters ?? []) visit(walk, parameter, exemption);
  if (fn.body) visit(walk, fn.body, exemption);
}

function runEach(
  walk: Walk,
  fns: readonly FunctionNode[],
  under: LayoutReadExemption | undefined,
): void {
  for (const fn of fns) runFunction(walk, fn, under);
}

function classChainOf(walk: Walk, declaration: ts.Node): ts.Node[] {
  if (!ts.isClassLikeDeclaration(declaration) || !inSource(declaration)) return [];
  const bases = (declaration.heritageClauses ?? [])
    .filter((clause) => clause.token === ts.SyntaxKind.ExtendsKeyword)
    .flatMap((clause) => clause.types.filter(ts.isExpressionWithTypeArguments))
    .flatMap((base) => declarationsOf(walk.library.compiled, unwrapped(base.expression)));
  return [declaration, ...bases.flatMap((base) => classChainOf(walk, base))];
}

function classesCreatedBy(walk: Walk, created: ts.Expression): ts.Node[] {
  return memberDeclarations(walk.library.compiled, unwrapped(created)).flatMap((declaration) =>
    classChainOf(walk, declaration),
  );
}

function createInstancesOf(
  walk: Walk,
  created: ts.Expression,
  under: LayoutReadExemption | undefined,
): void {
  for (const declaration of classesCreatedBy(walk, created)) {
    if (!ts.isClassLikeDeclaration(declaration)) continue;
    for (const member of declaration.members) {
      if (ts.isConstructorDeclaration(member)) runFunction(walk, member, under);
      else if (ts.isPropertyDeclaration(member) && member.initializer) {
        visit(walk, member.initializer, under);
      } else if (ts.isClassStaticBlockDeclaration(member)) visit(walk, member, under);
    }
  }
}

function accessorsRunBy(walk: Walk, node: ts.Node): FunctionNode[] {
  const wanted = isAssignedTo(node) ? ts.isSetAccessorDeclaration : ts.isGetAccessorDeclaration;
  return memberDeclarations(walk.library.compiled, node).filter(
    (declaration): declaration is FunctionNode =>
      wanted(declaration) && inSource(declaration) && declaration.body !== undefined,
  );
}

function gettersOf(members: readonly ts.ObjectLiteralElementLike[]): FunctionNode[] {
  return members.filter(
    (member): member is ts.ObjectLiteralElementLike & FunctionNode =>
      ts.isGetAccessorDeclaration(member) && member.body !== undefined,
  );
}

function gettersSpreadBy(walk: Walk, spread: ts.Expression): FunctionNode[] {
  const holders = holderLiterals(resolution(walk.library), spread) ?? [];
  return gettersOf(holders.flatMap((literal) => [...literal.properties]));
}

function gettersDestructuredBy(walk: Walk, binding: ts.Node): FunctionNode[] {
  if (!ts.isBindingElement(binding) || !ts.isObjectBindingPattern(binding.parent)) return [];
  const key: ts.Node | undefined = binding.propertyName ?? binding.name;
  const name = key !== undefined && ts.isIdentifier(key) ? key.text : undefined;
  const source = initializerOf(binding.parent.parent);
  if (name === undefined || source === undefined) return [];
  const holders = holderLiterals(resolution(walk.library), source) ?? [];
  return gettersOf(membersNamed(holders, [name]));
}

type Registration = { types: readonly string[] | undefined; listener: ts.Expression };

function typesOf(library: Library, argument: ts.Expression | undefined): string[] | undefined {
  if (argument === undefined) return undefined;
  const value = unwrapped(argument);
  if (!ts.isArrayLiteralExpression(value)) {
    const types = stringsIn(library.compiled, value);
    return types.length > 0 ? types : undefined;
  }
  const types = value.elements.map((element) =>
    ts.isSpreadElement(element) ? [] : stringsIn(library.compiled, element),
  );
  return types.every((type) => type.length > 0) ? types.flat() : undefined;
}

function registrationOf(library: Library, call: ts.CallExpression): Registration | undefined {
  const called = calledDeclaration(library.compiled, call);
  const registrar =
    called === undefined
      ? undefined
      : listenerRegistrars.find((declared) => isDeclared(called, declared));
  const listener = call.arguments[2];
  if (registrar === undefined || listener === undefined) return undefined;
  if (registrarsOfSettings.includes(registrar.name)) return { types: undefined, listener };
  return { types: typesOf(library, call.arguments[1]), listener };
}

function registrationsIn(walk: Walk, fn: FunctionNode): Registration[] {
  const known = walk.registrations.get(fn);
  if (known !== undefined) return known;
  const found: Registration[] = [];
  walk.registrations.set(fn, found);
  const look = (node: ts.Node): void => {
    if (isFunctionNode(node) && !runsWhereItStands(walk.later, node)) return;
    if (ts.isCallExpression(node)) {
      const registration = registrationOf(walk.library, node);
      if (registration !== undefined) found.push(registration);
    }
    node.forEachChild(look);
  };
  if (fn.body !== undefined) look(fn.body);
  return found;
}

function enclosingFunctionsOf(node: ts.Node): FunctionNode[] {
  const fn = enclosingFunction(node);
  return fn === undefined ? [] : [fn, ...enclosingFunctionsOf(fn)];
}

function runListenersFor(
  walk: Walk,
  call: ts.CallExpression,
  types: readonly string[] | undefined,
  under: LayoutReadExemption | undefined,
): void {
  for (const fn of enclosingFunctionsOf(call)) {
    for (const registration of registrationsIn(walk, fn)) {
      const heard =
        types === undefined ||
        registration.types === undefined ||
        registration.types.some((type) => types.includes(type));
      if (heard) {
        runEach(walk, functionsItMayBe(resolution(walk.library), registration.listener), under);
      }
    }
  }
}

function parameterIndexIn(
  library: Library,
  fn: FunctionNode | undefined,
  expression: ts.Expression | undefined,
): number | undefined {
  if (fn === undefined || expression === undefined) return undefined;
  const [declaration] = declarationsOf(library.compiled, unwrapped(expression));
  const index = (fn.parameters ?? []).findIndex((parameter) => parameter === declaration);
  return index === -1 ? undefined : index;
}

function typedBy(
  library: Library,
  fn: FunctionNode | undefined,
  expression: ts.Expression | undefined,
): Dispatched {
  const types = expression === undefined ? [] : stringsIn(library.compiled, expression);
  if (types.length > 0) return { ...dispatchesNothing, types };
  const index = parameterIndexIn(library, fn, expression);
  return index === undefined
    ? { ...dispatchesNothing, unknown: true }
    : { ...dispatchesNothing, parameters: [index] };
}

function domMethodCalled(walk: Walk, call: ts.CallExpression): string | undefined {
  if (walk.domMethods.has(call)) return walk.domMethods.get(call);
  const [member] = memberDeclarations(walk.library.compiled, unwrapped(call.expression)).filter(
    (declaration) => isDomLibraryFile(fileOf(declaration)),
  );
  const name = member === undefined ? undefined : nameOf(member);
  walk.domMethods.set(call, name);
  return name;
}

function domDispatchOf(
  walk: Walk,
  call: ts.CallExpression,
  within: FunctionNode | undefined,
): Dispatched | undefined {
  const { library } = walk;
  const name = domMethodCalled(walk, call);
  if (name === undefined) return undefined;
  if (name === eventDispatcher) {
    const event = call.arguments[0] && unwrapped(call.arguments[0]);
    return event !== undefined && ts.isNewExpression(event)
      ? typedBy(library, within, event.arguments?.[0])
      : { ...dispatchesNothing, unknown: true };
  }
  const types = eventsDispatchedBy[name];
  return types === undefined ? undefined : { ...dispatchesNothing, types };
}

function together(dispatched: readonly Dispatched[]): Dispatched {
  return {
    types: [...new Set(dispatched.flatMap(({ types }) => types))],
    unknown: dispatched.some(({ unknown }) => unknown),
    parameters: [...new Set(dispatched.flatMap(({ parameters }) => parameters))],
  };
}

function dispatchedAt(
  library: Library,
  call: ts.CallExpression,
  dispatched: Dispatched,
  within: FunctionNode | undefined,
): Dispatched {
  return together([
    { ...dispatched, parameters: [] },
    ...dispatched.parameters.map((index) => typedBy(library, within, call.arguments[index])),
  ]);
}

function dispatchesOf(walk: Walk, fn: FunctionNode): Dispatched {
  const known = walk.dispatches.get(fn);
  if (known !== undefined) return known;
  walk.dispatches.set(fn, dispatchesNothing);
  const found: Dispatched[] = [];
  const look = (node: ts.Node): void => {
    if (isFunctionNode(node) && !runsWhereItStands(walk.later, node)) return;
    if (ts.isCallExpression(node)) {
      const direct = domDispatchOf(walk, node, fn);
      if (direct !== undefined) found.push(direct);
      for (const called of functionsRunBy(walk, node)) {
        found.push(dispatchedAt(walk.library, node, dispatchesOf(walk, called), fn));
      }
    }
    node.forEachChild(look);
  };
  if (fn.body !== undefined) look(fn.body);
  const dispatched = together(found);
  walk.dispatches.set(fn, dispatched);
  return dispatched;
}

function dispatchesAny({ types, unknown, parameters }: Dispatched): boolean {
  return unknown || types.length > 0 || parameters.length > 0;
}

function heardTypes(dispatched: Dispatched): readonly string[] | undefined {
  return dispatched.unknown || dispatched.parameters.length > 0 ? undefined : dispatched.types;
}

function runListenersACallRuns(
  walk: Walk,
  call: ts.CallExpression,
  called: readonly FunctionNode[],
  under: LayoutReadExemption | undefined,
): void {
  const direct = domDispatchOf(walk, call, undefined);
  if (direct !== undefined) runListenersFor(walk, call, heardTypes(direct), under);
  for (const fn of called) {
    const dispatched = dispatchedAt(walk.library, call, dispatchesOf(walk, fn), undefined);
    if (dispatchesAny(dispatched)) {
      runListenersFor(
        walk,
        call,
        heardTypes(dispatched),
        under ?? exemptionOf(fn, walk.exemptions),
      );
    }
  }
}

function recordLayoutRead(walk: Walk, node: ts.Node, under: LayoutReadExemption | undefined): void {
  if (!readsLayout(walk.library, node)) return;
  const bucket = under ? walk.readsOfExemptions.get(under) : walk.reads;
  bucket?.add(node);
}

function runWhatItInvokes(walk: Walk, node: ts.Node, under: LayoutReadExemption | undefined): void {
  if (ts.isCallExpression(node)) {
    const called = functionsRunBy(walk, node);
    runEach(walk, called, under);
    runListenersACallRuns(walk, node, called, under);
  }
  if (ts.isTaggedTemplateExpression(node)) {
    runEach(walk, functionsItMayBe(resolution(walk.library), node.tag), under);
  }
  if (ts.isNewExpression(node)) createInstancesOf(walk, node.expression, under);
  if (
    ts.isPropertyAccessExpression(node) ||
    ts.isElementAccessExpression(node) ||
    (ts.isBindingElement(node) && ts.isObjectBindingPattern(node.parent))
  ) {
    runEach(walk, accessorsRunBy(walk, node), under);
  }
}

function runWhatItHandsOnNow(
  walk: Walk,
  node: ts.Node,
  under: LayoutReadExemption | undefined,
): void {
  if (ts.isSpreadAssignment(node) || ts.isSpreadElement(node)) {
    runEach(walk, gettersSpreadBy(walk, node.expression), under);
  }
  const position = ts.isExpression(node) ? runsNowWhereItIs(walk.later, node) : undefined;
  if (position !== undefined) {
    runEach(walk, functionsItMayBe(resolution(walk.library, position.pruned), node), under);
  }
}

function visit(walk: Walk, node: ts.Node, under: LayoutReadExemption | undefined): void {
  if (isFunctionNode(node)) {
    if (runsWhereItStands(walk.later, node)) runFunction(walk, node, under);
    return;
  }
  if (ts.isClassLikeDeclaration(node)) return;
  recordLayoutRead(walk, node, under);
  runWhatItInvokes(walk, node, under);
  runEach(walk, gettersDestructuredBy(walk, node), under);
  runWhatItHandsOnNow(walk, node, under);
  node.forEachChild((child) => visit(walk, child, under));
}

function withoutFollowers(reads: Iterable<ts.Node>): ts.Node[] {
  return [...reads].filter((node) => !followers.some((home) => isInHome(node, home)));
}

export function layoutReadsRuleWith(exemptions: readonly LayoutReadExemption[]): PrimitiveRule {
  return {
    description: `what a public function runs as it goes live reads no layout member (${layoutMembers.join(", ")}) outside a listener or an observer callback, but in a module that follows the value it reads (${followers.map(({ file }) => file).join(", ")}) or in a function an exemption names with its reason`,
    rule: (library) => {
      const later = laterOf(library);
      const walk: Walk = {
        library,
        later,
        exemptions,
        reads: new Set(),
        readsOfExemptions: new Map(),
        visited: new Map(),
        dispatches: new Map(),
        registrations: new Map(),
        calls: new Map(),
        domMethods: new Map(),
      };
      for (const module of publicModules(library)) {
        runEach(walk, exportedFunctions(module).all, undefined);
      }
      const unexempted = withoutFollowers(walk.reads).map(
        (node) =>
          `${located(node)}: ${node.getText()}: a public primitive reads layout here as it goes live, and keeps what it read when a stylesheet or a resize changes the layout later. Read it inside a listener or an observer callback, follow the value through internal-scroll.ts, or add an exemption with its reason to layoutReadExemptions.`,
      );
      const unused = exemptions
        .filter((exemption) => library.modules.some(({ file }) => file === exemption.file))
        .filter(
          (exemption) => withoutFollowers(walk.readsOfExemptions.get(exemption) ?? []).length === 0,
        )
        .map(
          ({ file, fn }) =>
            `${file}: ${fn} reads no layout as a primitive goes live, so drop its entry from layoutReadExemptions.`,
        );
      return [...unexempted, ...unused, ...listenersRunAtOnce(later)];
    },
  };
}

export const layoutReadsRule: PrimitiveRule = layoutReadsRuleWith(layoutReadExemptions);
