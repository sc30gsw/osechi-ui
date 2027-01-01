import { createSignal, For } from "solid-js";
import { Box, Button, CloseIcon, Drawer, type DrawerSnapPoint } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";

const steps = Array.from({ length: 24 }, (_, index) => `Turn ${index + 1}`);

const half = 0.5;
const whole = 0.92;

export function DrawerPartsSection() {
  const [opened, setOpened] = createSignal(false);
  const [height, setHeight] = createSignal<DrawerSnapPoint>(half);
  const open = () => {
    setHeight(half);
    setOpened(true);
  };

  return (
    <Box component="section" id="drawer-parts" aria-label="Drawer built from parts">
      <h2>Drawer built from parts</h2>
      <Button onClick={open}>Show the route</Button>
      <p>The app records the route as {opened() ? `opened at ${height()}` : "closed"}.</p>
      <Drawer.Root
        opened={opened()}
        onClose={() => setOpened(false)}
        keepMounted
        position="bottom"
        snapPoints={[half, whole]}
        defaultActiveSnapPoint={half}
        activeSnapPoint={height()}
        onSnapPointChange={(next) => setHeight(next)}
        withHandle
        dragHandlePosition="inside"
        stickyHeader
        stickyFooter
        padding="lg"
        shadow="xl"
        zIndex={250}
        portalProps={{ id: "drawer-parts-portal", reuseTargetNode: false }}
        ref={refOf("DrawerRoot")}
      >
        <Drawer.Overlay
          color="rgb(0, 0, 0)"
          backgroundOpacity={0.3}
          gradient={undefined}
          radius={0}
          center={false}
          zIndex={240}
          transitionProps={{ duration: 300 }}
          ref={refOf("DrawerOverlay")}
        />
        <Drawer.Content
          radius="2xl"
          shadow="lg"
          transitionProps={{ duration: 300 }}
          ref={refOf("DrawerContent")}
        >
          <Drawer.Header ref={refOf("DrawerHeader")}>
            <Drawer.Title ref={refOf("DrawerTitle")}>Route</Drawer.Title>
            <Drawer.CloseButton
              aria-label="Close the route"
              size="lg"
              variant="subtle"
              radius="xl"
              icon={<CloseIcon />}
              iconSize={18}
              disabled={false}
              ref={refOf("DrawerCloseButton")}
            />
          </Drawer.Header>
          <Drawer.Body ref={refOf("DrawerBody")}>
            <For each={steps}>{(step) => <p>{step}</p>}</For>
          </Drawer.Body>
          <Drawer.Footer ref={refOf("DrawerFooter")}>
            <Button onClick={() => setOpened(false)}>Start</Button>
          </Drawer.Footer>
        </Drawer.Content>
      </Drawer.Root>
    </Box>
  );
}

placeOnPage(DrawerPartsSection, 198);
