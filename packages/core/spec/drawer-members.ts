import {
  dialogMembers,
  bodyStyleProps,
  headerStyleProps,
  titleStyleProps,
  topLayerStyleProps,
} from "#/spec/dialog-members.ts";
import { drawerReference } from "#/spec/drawer-reference.ts";
import { fixture, unbuilt } from "#/spec/fixtures.ts";

export const drawerMembers = dialogMembers({
  family: "Drawer",
  reference: drawerReference,
  members: [
    { name: "DrawerOverlay", part: "overlay", styleProps: topLayerStyleProps },
    {
      name: "DrawerContent",
      part: "content",
      parts: ["root", "handle", "viewport"],
      styleProps: topLayerStyleProps,
    },
    { name: "DrawerHeader", part: "header", styleProps: headerStyleProps },
    { name: "DrawerTitle", part: "title", styleProps: titleStyleProps },
    { name: "DrawerCloseButton", part: "close" },
    { name: "DrawerBody", part: "body", styleProps: bodyStyleProps },
    { name: "DrawerFooter", part: "footer", styleProps: headerStyleProps },
  ],
  whole: (props) =>
    unbuilt("Drawer", { label: "Dialog", opened: true, withHandle: true, ...props }, [
      fixture("DrawerFooter", {}, "Footer"),
    ]),
  compound: (props) =>
    unbuilt("DrawerRoot", { opened: true, ...props }, [
      fixture("DrawerContent", {}, [fixture("DrawerBody", {}, "Body")]),
    ]),
  parted: (of) =>
    unbuilt("DrawerRoot", { opened: true, withHandle: true }, [
      unbuilt("DrawerOverlay", of("DrawerOverlay")),
      unbuilt("DrawerContent", of("DrawerContent"), [
        unbuilt("DrawerHeader", of("DrawerHeader"), [
          unbuilt("DrawerTitle", of("DrawerTitle"), "Places"),
          unbuilt("DrawerCloseButton", of("DrawerCloseButton")),
        ]),
        unbuilt("DrawerBody", of("DrawerBody"), "Body"),
        unbuilt("DrawerFooter", of("DrawerFooter"), "Footer"),
      ]),
    ]),
});
