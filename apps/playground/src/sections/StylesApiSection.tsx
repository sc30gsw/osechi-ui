import { Box, Button, createTheme, Disclosure, OsechiProvider } from "@osechi/core";
import { themeFunctionsPrimaryColor } from "#/src/sections/theme-setups.ts";

const functionsTheme = createTheme({ primaryColor: themeFunctionsPrimaryColor });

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
      <OsechiProvider theme={functionsTheme} withCssVariables={false}>
        <Box
          variant="outlined"
          classes={(_theme, props) => ({ root: props.variant })}
          styles={(theme) => ({ root: { "--playground-from-styles": theme.primaryColor } })}
          vars={(theme) => ({ root: { "--playground-from-vars": theme.primaryColor } })}
          style={[
            { padding: "0.5rem" },
            (theme) => ({ "--playground-from-style": theme.primaryColor }),
          ]}
        >
          Theme functions
        </Box>
      </OsechiProvider>
      <Button unstyled>Unstyled</Button>
      <button>Plain button</button>
    </Box>
  );
}
