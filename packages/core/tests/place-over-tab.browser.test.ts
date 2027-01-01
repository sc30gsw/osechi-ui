import { expect, onTestFinished, test } from "vite-plus/test";
import { placeOverTab } from "#/src/place-over-tab.ts";

const styled = (parent: Element, css: string) => {
  const element = parent.appendChild(document.createElement("div"));
  element.style.cssText = css;
  return element;
};

function listWithATab() {
  const list = styled(
    document.body,
    "position:absolute;left:60px;top:90px;width:200px;height:100px;overflow:auto;border:solid;border-width:5px 0 0 3px;box-sizing:border-box;transform:scale(2,0.5);transform-origin:0 0",
  );
  onTestFinished(() => list.remove());
  styled(list, "width:900px;height:900px");
  const tab = styled(list, "position:absolute;left:40px;top:30px;width:50px;height:20px");
  list.scrollTo(7, 11);
  return { list, tab };
}

test("the mark gets the place and the size that the tab has in its list, in a list that is scrolled, scaled and has a border", () => {
  const { list, tab } = listWithATab();
  expect([list.scrollLeft, list.scrollTop]).toEqual([7, 11]);
  const mark = styled(list, "position:absolute");

  placeOverTab(mark, tab);

  const placed = ["left", "top", "width", "height"].map((name) =>
    Number.parseFloat(mark.style.getPropertyValue(`--active-tab-${name}`)),
  );
  for (const [index, wanted] of [40, 30, 50, 20].entries()) {
    expect(placed[index], `length ${index}`).toBeCloseTo(wanted, 1);
  }
});

test("a mark that moves on at once slides from the tab it was placed over", () => {
  const { list, tab } = listWithATab();
  const mark = styled(
    list,
    "position:absolute;left:var(--active-tab-left);transition:left 60s linear",
  );

  placeOverTab(mark, tab);
  mark.style.setProperty("--active-tab-left", "500px");

  expect(Number.parseFloat(getComputedStyle(mark).left)).toBeCloseTo(40, 0);
});
