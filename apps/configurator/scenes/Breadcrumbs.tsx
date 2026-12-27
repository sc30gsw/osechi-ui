import { Breadcrumbs, type BreadcrumbsProps, Link, Text } from "@osechi/core";

export function Demo(props: BreadcrumbsProps) {
  return (
    <Breadcrumbs {...props}>
      <Link href="#home">Home</Link>
      <Link href="#library">Library</Link>
      <Text span inherit aria-current="page">
        Data
      </Text>
    </Breadcrumbs>
  );
}
