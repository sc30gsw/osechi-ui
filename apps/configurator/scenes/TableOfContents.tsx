import { TableOfContents, type TableOfContentsProps } from "@osechi/core";

const theRecipe = { selector: "#recipe :is(h3, h4)" };

export function Demo(props: TableOfContentsProps) {
  return (
    <>
      <TableOfContents scrollSpyOptions={theRecipe} {...props} />
      <div id="recipe">
        <h3>Sushi rice</h3>
        <h4>Wash the rice</h4>
        <h4>Season the rice</h4>
      </div>
    </>
  );
}
