import { Box, Button, createTheme, Group, OsechiProvider, Transition } from "@osechi/core";
import { createSignal } from "solid-js";
import {
  lastHandler,
  sizeRadiusMotionNames,
  sizeRadiusMotionSection,
  sizeRadiusMotionValues,
} from "#/src/sections/size-radius-motion-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

const radiusTheme = createTheme({ defaultRadius: sizeRadiusMotionValues.defaultRadius });

export function SizeRadiusMotionSection() {
  const [mounted, setMounted] = createSignal(true);
  const [handler, setHandler] = createSignal(sizeRadiusMotionNames.noHandler);
  return (
    <Box
      component="section"
      id={sizeRadiusMotionValues.href.slice(1)}
      aria-label={sizeRadiusMotionSection}
    >
      <p>
        <a href={sizeRadiusMotionValues.href}>{sizeRadiusMotionNames.link}</a>: a Button at the
        control height, which steps down from 48rem, Buttons under a theme of defaultRadius{" "}
        {sizeRadiusMotionValues.defaultRadius}, a panel that fades in and out, and a panel that
        waits before it goes, both at once where the user asks for reduced motion.
      </p>
      <Group>
        <Button>{sizeRadiusMotionNames.height}</Button>
      </Group>
      <Group id={sizeRadiusMotionValues.themedId}>
        <OsechiProvider
          theme={radiusTheme}
          cssVariablesSelector={`#${sizeRadiusMotionValues.themedId}`}
        >
          <Button>{sizeRadiusMotionNames.themedRadius}</Button>
          <Button radius={sizeRadiusMotionValues.ownRadius}>
            {sizeRadiusMotionNames.ownRadius}
          </Button>
        </OsechiProvider>
      </Group>
      <Button
        aria-expanded={mounted() ? "true" : "false"}
        onClick={() => setMounted((shown) => !shown)}
      >
        {sizeRadiusMotionNames.toggle}
      </Button>
      <Transition
        mounted={mounted()}
        transition={sizeRadiusMotionValues.transition}
        duration={sizeRadiusMotionValues.duration}
      >
        {(style) => <p style={style()}>{sizeRadiusMotionNames.panel}</p>}
      </Transition>
      <p>{lastHandler(handler())}</p>
      <Transition
        {...sizeRadiusMotionValues.waiting}
        mounted={mounted()}
        onEnter={() => setHandler("onEnter")}
        onEntered={() => setHandler("onEntered")}
        onExit={() => setHandler("onExit")}
        onExited={() => setHandler("onExited")}
      >
        {(style) => <p style={style()}>{sizeRadiusMotionNames.waitingPanel}</p>}
      </Transition>
    </Box>
  );
}

placeOnPage(SizeRadiusMotionSection, 360);
