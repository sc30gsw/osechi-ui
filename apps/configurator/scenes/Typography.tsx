import { Typography, type TypographyProps } from "@osechi/core";

export function Demo(props: TypographyProps) {
  return (
    <Typography {...props}>
      <h2>Brewing green tea</h2>
      <p>
        Use <a href="#water">fresh water</a>, cooled to about <strong>70 degrees</strong>.
      </p>
      <ul>
        <li>A small pot</li>
        <li>Two spoons of leaves</li>
      </ul>
      <blockquote>A cup is a pause.</blockquote>
    </Typography>
  );
}
