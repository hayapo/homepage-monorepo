# Homepage Monorepo

複数のサイト/アプリを 1 つの Turborepo で管理するためのモノレポです。Vite を中心に、ブログは Hono + Honox + MDX で構成し、Cloudflare Workers にデプロイします。

## 構成

### Apps

- `apps/blog` - ブログ本体。HonoX + Vite で構成されていて、mdxで記事を執筆する。
- `apps/homepage` - メインの Web サイト（HonoX + Vite）
- `apps/admin` - ブラウザで記事を書いて公開する編集画面。詳しくは [admin の README](apps/admin/README.md)

### Packages

- `packages/ui` - 共有 UI コンポーネント
- `packages/blog-content` - blog と admin で共有する記事まわり（カテゴリー、MDX のプラグイン、記事のレイアウトと CSS）
- `packages/biome-config` - Biome 設定の共通化
- `packages/typescript-config` - TypeScript 設定の共通化

## 事前準備

- Node.js
- pnpm `12.14.0`

## セットアップ

```sh
pnpm install
```

## よく使うコマンド

```sh
pnpm dev     # すべてのアプリを開発モードで起動
pnpm build   # 全体ビルド
pnpm lint    # lint
pnpm check   # Biome check
pnpm format  # Biome fix
pnpm test    # テスト（admin）
```

`main` への push と PR では、GitHub Actions（`.github/workflows/ci.yml`）が2つのジョブを並行して実行します。`biome` ジョブは `biome check` を行い、`test` ジョブは `pnpm build` のあとで `pnpm test` を行います。action は commit SHA で固定してあり、更新は `pinact run -u` で行います。デプロイは Cloudflare Workers Builds が行い、CI の結果は待ちません。

特定のアプリのみ起動する場合:

```sh
pnpm --filter blog dev
pnpm --filter homepage dev
```

## メモ

- ルートのコマンドは Turborepo 経由で各パッケージの同名タスクを実行します。
- それぞれのアプリ固有の詳細は `apps/*` 内の設定や `package.json` を参照してください。

ブログのベースパス設定・開発URL・デプロイ手順は [ブログのREADME](apps/blog/README.md) を参照してください。
