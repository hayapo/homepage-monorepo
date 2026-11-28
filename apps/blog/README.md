# ブログの開発と配信

ブログは HonoX + Vite + MDX で構成し、記事を静的生成して Cloudflare Workers に配信します。

## ベースパス

ブログ内の `apps/blog/config.ts` で指定します。

```ts
export const BLOG_BASE_PATH = "/blog";
```

`/notes` や `/` も指定できます。環境変数による上書きは行いません。変更後は開発サーバーを再起動するか、ブログを再ビルドしてください。Turborepoもこの設定をキャッシュの依存対象として扱います。

Vite の `base` → `import.meta.env.BASE_URL` → `app/lib/url.ts` の順で参照します。ブログ内のリンクには `blogUrl()` を使います。記事内の相対画像 URL はそのまま使えます。

ホームページはブログのベースパスを参照しません。本番のWorkerへの振り分けとブログトップのリダイレクトはCloudflare側で管理します。

## 開発

リポジトリルートで実行します。

```sh
pnpm run dev
# ブログだけ起動する場合
pnpm --filter blog run dev
```

起動ログに表示される `http://localhost:<port>/blog/` を開きます。ホームページとブログは別ポートです。開発用の同一ポートへのプロキシはありません。

## ビルドと検証

```sh
pnpm --filter blog run build
pnpm --filter blog exec wrangler dev
```

`wrangler dev` のローカル URL に `/blog/` を付けて確認します。生成HTML・CSS・JS・画像は `dist/public/<ベースパス>/`、Worker本体は `dist/index.js` に出力します。ビルド開始時に旧出力を消すため、ベースパスや記事の変更前の生成物は残りません。

公開ファイルの配置は `vite.config.ts` の `closeBundle` フックで、サーバービルド完了後に行います。クライアントビルドや開発サーバーでは実行しません。

## 本番配信

`hayapo.dev` がCloudflareで管理されていることを前提に、以下を設定します。

| 対象                | Cloudflareの設定                  | 処理                                        |
| ------------------- | --------------------------------- | ------------------------------------------- |
| `hayapo.dev/*`      | Worker Route                      | homepage Workerへ配信                       |
| `hayapo.dev/blog*`  | Worker Route（より具体的なので優先） | blog Workerへ配信                           |
| `hayapo.dev/blog`   | Redirect Rules（Single Redirect） | `https://hayapo.dev/blog/`へ308リダイレクト |
| `blog.hayapo.dev/*` | Redirect Rules（Single Redirect） | `https://hayapo.dev/blog/<パス>`へ301リダイレクト |

Worker Routeは各アプリの `wrangler.jsonc` に宣言してあり、デプロイ時にCloudflareへ反映されます。アプリ内でWorker間の振り分けは行いません。`workers_dev` と `preview_urls` は無効にしてあり、公開の入口は `hayapo.dev` だけです。Routeを使うため、`hayapo.dev` にはプロキシ有効のDNSレコード（例：`AAAA 100::`）が必要です。

旧Astro版の記事URL `/blog/<slug>` は、Worker（`app/server.ts`）が `/blog/entries/<slug>/` へ301リダイレクトします。存在しないslugは404です。

Redirect RuleはCloudflareダッシュボードで `hayapo.dev` のルール作成画面から設定します。

- 条件（Custom filter expression）：`(http.host eq "hayapo.dev" and http.request.uri.path eq "/blog")`
- 転送先の種類：Static
- 転送先URL：`https://hayapo.dev/blog/`
- ステータスコード：308
- Preserve query string：有効

このRedirect Ruleは `wrangler deploy` では作成されないため、本番公開前にCloudflare側で設定してください。`/blog/`自体は条件に含まれず、リダイレクトループを防げます。

参考：[CloudflareのRedirect Rule作成手順](https://developers.cloudflare.com/rules/url-forwarding/single-redirects/create-dashboard/)

Cloudflareの設定はローカルには適用されません。開発中はブログのポートへ直接アクセスします。ブログのVite開発サーバーには、ローカルでの `/blog` → `/blog/` のリダイレクトを残しています。

本番のデプロイは Cloudflare Workers Builds が `main` への push を受けて行います（設定は下記）。手元からのデプロイは非常時だけにします。

```sh
pnpm --filter homepage run deploy
pnpm --filter blog run deploy
```

`apps/blog/config.ts` はCloudflareのRouteを自動変更しません。公開パスを変更する場合は `wrangler.jsonc` のRouteとCloudflareのRedirect Ruleも合わせて更新します。`/` に配置する場合は、ホームページとドメインを共有する現在の振り分けも見直してください。

## Workers Builds

Worker（`homepage`・`blog`・`blog-admin`）ごとに、ダッシュボードの Settings → Build で次のように設定します。Root directory はリポジトリのルートです（pnpm のワークスペースと `packages/*` を解決するため）。

| Worker     | Build command                              | Deploy command                                                                       | Build watch paths                                        |
| ---------- | ------------------------------------------ | ------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| `homepage` | `pnpm turbo run build --filter=homepage`   | `cd apps/homepage && npx wrangler deploy`                                            | `apps/homepage/**`, `packages/**`, `pnpm-lock.yaml`      |
| `blog`     | `pnpm turbo run build --filter=blog`       | `cd apps/blog && npx wrangler deploy`                                                | `apps/blog/**`, `packages/**`, `pnpm-lock.yaml`          |
| `blog-admin` | `pnpm turbo run build --filter=admin`      | `cd apps/admin && npx wrangler d1 migrations apply DB --remote && npx wrangler deploy` | `apps/admin/**`, `packages/**`, `pnpm-lock.yaml`         |

- **homepage と blog は、接続した時点で本番が切り替わります。** 接続すると最初のデプロイが走り、`hayapo.dev/*` と `hayapo.dev/blog*` の route が有効になるためです。旧構成（Pages とリバースプロキシ）から移すときは、次の順に続けて行います。
  1. 旧 Pages の最新デプロイの URL を控える（戻すときに使う）。
  2. Worker `hayapo-dev-reverse-proxy` の route を削除する。
  3. Pages から `hayapo.dev` と `blog.hayapo.dev` のカスタムドメインを外す。
  4. DNS で `hayapo.dev` と `blog.hayapo.dev` を `AAAA 100::`（プロキシ有効）にし、上の表の Redirect Rule を作る。
  5. homepage と blog の Workers Builds を接続する。
  6. `curl -I` で `/`、`/blog/`、`/blog/entries/<slug>/`、旧 URL の `/blog/<slug>`（301）、`blog.hayapo.dev/...`（301）を確かめる。おかしければ 2〜4 を逆の順に戻す。
- admin は `admin.hayapo.dev` の新しいサブドメインなので、いつ接続しても既存のサイトには影響しません。
- Production branch は `main`、Non-production branch のビルドはオフにします。
- Worker 名は各 `wrangler.jsonc` の `name` と一致させます。
- admin が記事をコミットすると、watch paths により blog だけが再ビルドされます。
- ロールバックはダッシュボードの Deployments から前の版を選びます（`wrangler rollback` でも可）。
