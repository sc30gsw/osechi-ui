import { defineRule, type ESTree } from "vite-plus/lint/plugins";

const componentName = /^[A-Z_$]/;

function isComponent({ name }: ESTree.JSXOpeningElement): boolean {
  return (
    name.type === "JSXMemberExpression" ||
    (name.type === "JSXIdentifier" && componentName.test(name.name))
  );
}

function withoutTypes(value: ESTree.Node): ESTree.Node {
  switch (value.type) {
    case "TSAsExpression":
    case "TSNonNullExpression":
    case "TSSatisfiesExpression":
    case "ParenthesizedExpression":
      return withoutTypes(value.expression);
    default:
      return value;
  }
}

function isPassedOn(value: ESTree.Node): boolean {
  switch (value.type) {
    case "Identifier":
    case "ArrowFunctionExpression":
    case "FunctionExpression":
    case "ArrayExpression":
    case "CallExpression":
      return true;
    case "MemberExpression":
      return value.property.type !== "PrivateIdentifier";
    case "ChainExpression": {
      const { expression } = value;
      return (
        expression.type === "MemberExpression" &&
        expression.optional &&
        !expression.computed &&
        expression.property.type !== "PrivateIdentifier" &&
        expression.object.type === "Identifier"
      );
    }
    default:
      return false;
  }
}

const message =
  "Put this `ref` in an array, as in `ref={[shown ? first : second]}`. Solid's compiler passes on only a name, a member, a call, a function or an array as the `ref` of a component. It drops any other expression without a warning, so the component never gets the `ref`.";

export const noDroppedComponentRef = defineRule({
  create(context) {
    return {
      JSXAttribute(node) {
        const { name, parent, value } = node;
        if (name.type !== "JSXIdentifier" || name.name !== "ref" || value === null) return;
        if (parent.type !== "JSXOpeningElement" || !isComponent(parent)) return;
        const given = value.type === "JSXExpressionContainer" ? value.expression : value;
        if (isPassedOn(withoutTypes(given))) return;
        context.report({ node: value, message });
      },
    };
  },
});
