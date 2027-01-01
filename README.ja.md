# Osechi UI

> v1.0.0 を開発中です。

[English](README.md)

**UI の 90% は振る舞いです。**

Osechi UI は、Solid 2.0 のためのコンポーネントライブラリです。

おせちは、正月に食べる日本の伝統料理です。鯛は「めでたい」、れんこんは「先の見通しがよい」など、一品ごとに意味があります。料理は、重箱という、仕切りがあり、段を重ねる箱に詰めます。

私たちは、この考え方に着想を得ました。一つひとつに意味を込め、仕切りで分け、一つの箱にそろえる。UI もそうあるべきだと考えています。

- **一の重：一品ごとに意味がある。** 各コンポーネントの振る舞いを先に仕様として定義し、実際のブラウザで確かめます。
- **二の重：仕切りで、隣と混ざらない。** Osechi UI のスタイルは、あなたが作ったほかの要素の見た目を変えません。コンポーネントの見た目は、あなたの CSS で上書きできます。
- **三の重：一箱にそろう。** 一つのコンポーネントの使い方を覚えれば、ほかも同じように使えます。見た目は、アプリ全体の色から、コンポーネントの中のアイコンまで変えられます。
- **与の重：人も AI も同じ箸で。** 人だけでなく、AI もコンポーネントを読み、実装しやすいように作ります。アプリの中の AI は、コンポーネントを操作することもできます。

詳細は、[Osechi UI の哲学](PHILOSOPHY.ja.md)を読んでください。

## 使い方

Solid 2.0 と、Solid の Vite プラグイン（`@solidjs/vite-plugin`）を使うアプリで動きます。スタイルを一度だけ読み込み、アプリ全体を `OsechiProvider` で囲みます。

```tsx
import "@osechi/core/styles.css";
import { Button, OsechiProvider } from "@osechi/core";

export function App() {
  return (
    <OsechiProvider>
      <Button onClick={() => console.log("saved")}>保存</Button>
    </OsechiProvider>
  );
}
```

### Tailwind CSS

Tailwind CSS v4 を使うアプリでは、`styles.css` の代わりに `tailwind.css` を読み込みます。これで、Tailwind CSS のクラスがライブラリのスタイルより優先されます。

```css
@import "tailwindcss";
@import "@osechi/core/tailwind.css";
```

### 自分の CSS を `@layer` に入れる場合

`@layer` に入れていない CSS は、そのままでライブラリのスタイルより優先されます。`@layer` に入れる場合は、CSS の先頭で順番を決め、自分のレイヤーを `osechi` より後に書きます。

```css
@layer ui-sdk, osechi, app;
```

## パッケージ

| パッケージ                                              | 内容                                                               |
| ------------------------------------------------------- | ------------------------------------------------------------------ |
| [`@osechi/core`](packages/core)                         | コンポーネントと Theme                                             |
| [`@osechi/primitives`](packages/primitives)             | コンポーネントの土台になる、状態と振る舞いの関数。単体でも使えます |
| [`@osechi/form`](packages/form)                         | フォームの状態と入力の検証                                         |
| [`@osechi/dates`](packages/dates)                       | 日付と時刻のコンポーネント                                         |
| [`@osechi/data-grid`](packages/data-grid)               | データを表で見せる DataGrid                                        |
| [`@osechi/modals`](packages/modals)                     | 関数を呼んで開くモーダル                                           |
| [`@osechi/carousel`](packages/carousel)                 | カルーセル                                                         |
| [`@osechi/dropzone`](packages/dropzone)                 | ファイルを受け取る領域                                             |
| [`@osechi/animated`](packages/animated)                 | 動きのあるコンポーネントと、端末の枠                               |
| [`@osechi/colors-generator`](packages/colors-generator) | 1 色から、Theme で使う 10 段階の色を作る関数                       |

## 注意事項

- **CSS で上書きできない所があります。** Popover が開く位置など、一部はライブラリ側で決めています。
- **基準に届かない配色があります。** 初期設定の配色の一部は、文字と背景などの明るさの差が、WCAG AA の基準に届きません（[基準に届かない配色の一覧](tests/support/contrast-exceptions)）。

## ロードマップ

これから加える機能と進み具合は、[ロードマップ](ROADMAP.md)で公開しています。
