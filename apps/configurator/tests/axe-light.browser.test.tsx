import { everyConfiguratorPassesAxeIn } from "#/tests/support/axe-of-every-configurator.ts";
import { configuredComponents } from "#/tests/support/inputs.ts";
import { isReached } from "../../../tests/support/reached-components.ts";

everyConfiguratorPassesAxeIn("light", configuredComponents.filter(isReached));
