import { Breadcrumbs, type BreadcrumbsEllipsisProps, Link, Text } from "@osechi/core";

export function Demo(props: BreadcrumbsEllipsisProps) {
  return (
    <Breadcrumbs>
      <Link href="#home">Home</Link>
      <Breadcrumbs.Ellipsis {...props} />
      <Text span inherit aria-current="page">
        Data
      </Text>
    </Breadcrumbs>
  );
}
