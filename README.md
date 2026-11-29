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

PR と `main` への push では、GitHub Actions の CI（`.github/workflows/ci.yml`）が2つのジョブを並行して実行します。`biome` ジョブは `biome check` を行い、`test` ジョブは `pnpm build` のあとで `pnpm test` を行います。action は commit SHA で固定してあり、更新は `pinact run -u` で行います。`main` への push では、`.github/workflows/deploy.yml` が CI を呼び、2つのジョブが通ったあとに、変更のあったアプリだけを Cloudflare Workers にデプロイします（設定は [ブログの README](apps/blog/README.md) の「デプロイ（GitHub Actions）」）。

特定のアプリのみ起動する場合:

```sh
pnpm --filter blog dev
pnpm --filter homepage dev
```

## スマホから開発サーバーを見る

Cloudflare Tunnel で手元の開発サーバーを `dev.hayapo.dev`（homepage と `/blog`）と `dev-admin.hayapo.dev`（admin）に出し、本番の admin と同じ Cloudflare Access で守ります。開発中の admin は Access の検証を省くので、Access を設定する前にトンネルを動かさないでください。

初回だけ:

1. `brew install cloudflared`
2. `cloudflared tunnel login`（ブラウザで `hayapo.dev` のゾーンを選ぶ）
3. `cloudflared tunnel create hayapo-dev`（認証情報は `~/.cloudflared/` に置かれ、リポジトリには入らない）
4. `cloudflared tunnel route dns hayapo-dev dev.hayapo.dev` と `cloudflared tunnel route dns hayapo-dev dev-admin.hayapo.dev`
5. Zero Trust の Access → Applications で、`dev.hayapo.dev` と `dev-admin.hayapo.dev` を対象に Self-hosted アプリケーションを作る。Policy は本番の admin と同じにする（自分のメールアドレス、Login Method = GitHub）。

ふだんは `pnpm dev` と `pnpm tunnel` を別々のターミナルで動かし、スマホで https://dev.hayapo.dev/ と https://dev-admin.hayapo.dev/ を開きます。トンネルの振り分けはルートの `cloudflared.yml` にあります。トンネル越しの admin からは公開できません（GitHub の OAuth の戻り先が本番の `admin.hayapo.dev` のため）。

## メモ

- ルートのコマンドは Turborepo 経由で各パッケージの同名タスクを実行します。
- それぞれのアプリ固有の詳細は `apps/*` 内の設定や `package.json` を参照してください。

ブログのベースパス設定・開発URL・デプロイ手順は [ブログのREADME](apps/blog/README.md) を参照してください。
