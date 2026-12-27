import { withSharedLook } from "#/packages/core/src/shared-look.ts";
import { ts } from "#/scripts/syntax.ts";

type SharedLookCall = { readonly look: ts.Expression; readonly own: ts.Expression };

export function sharedLookCall(written: ts.Expression | undefined): SharedLookCall | undefined {
  if (written === undefined || !ts.isCallExpression(written)) return undefined;
  if (written.expression.getText() !== withSharedLook.name) return undefined;
  const [look, own] = written.arguments;
  return look === undefined || own === undefined ? undefined : { look, own };
}
