import { Box, Button, Disclosure } from "@solix/core";

export function StylesApiSection() {
  return (
    <Box component="section" aria-label="Styles API">
      <Button classes={{ root: "danger" }}>Class from classes.root</Button>
      <Disclosure
        label="Styled parts"
        classes={{ summary: "danger outlined" }}
        styles={{
          summary: {
            "background-color": "var(--playground-part-background)",
            color: "var(--playground-part-text)",
          },
        }}
      >
        Content of the styled parts
      </Disclosure>
      <Box
        variant="outlined"
        size="lg"
        mod={["active", { orientation: "vertical" }]}
        attributes={{ root: { title: "From attributes" } }}
      >
        Data attributes
      </Box>
      <Box renderRoot={(root) => <a href="#styles-api" {...root} />}>A link renderRoot renders</Box>
      <Button unstyled>Unstyled</Button>
      <button>Plain button</button>
    </Box>
  );
}
