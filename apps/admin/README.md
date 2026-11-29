# ブログの編集画面（admin）

`admin.hayapo.dev` で、ブラウザから記事を書き、下書き保存、公開、更新、非公開化ができます。HonoX + Vite で構成し、Cloudflare Workers で動かします。

## しくみ

| 状態   | 本文                                             | 画像                           | 書き込みに必要な認証            |
| ------ | ------------------------------------------------ | ------------------------------ | ------------------------------- |
| 公開中 | GitHub の `apps/blog/app/entries/<slug>/index.mdx` | 同じディレクトリ               | Access + 毎回の GitHub 認証     |
| 下書き | D1 の `drafts` テーブル                          | R2 の `drafts/<draftId>/<name>` | Access だけ                     |

- 一時保存はその端末のブラウザだけに残ります（本文と undo は localStorage、画像は IndexedDB）。下書き保存でサーバーに送ります。
- 公開・更新・非公開化は、そのたびに GitHub App の OAuth をポップアップで通します。取得したトークンは暗号化して2分間だけ cookie に置き、1回使ったらすぐ失効させます。長期間有効な書き込み用トークンは置きません。
- 公開すると `entries/<slug>/` に1コミットで入り、CI が通ったあとに blog が再デプロイされます。`publishedAt`・`updatedAt` はサーバーが入れます。
- エディタは CodeMirror 6 で、カーソルのない行は記号を隠して記事と同じ文字組みで表示します。「本番プレビュー」は、記事の JS を実行せずに MDX を HTML に変換し、スクリプトを許可しない iframe に表示します。

## 初回の設定（ダッシュボードで行う）

1. **D1 と R2**
   ```sh
   pnpm --filter admin exec wrangler d1 create admin-drafts   # 出力された database_id を wrangler.jsonc に書く
   pnpm --filter admin exec wrangler r2 bucket create admin-draft-images
   ```
   R2 のバケットは公開しません（Worker を通してだけ読みます）。
2. **GitHub App**（Settings → Developer settings → GitHub Apps → New）
   - Callback URL: `https://admin.hayapo.dev/auth/github/callback`
   - 「Expire user authorization tokens」を有効にする。Webhook は無効にする。
   - Repository permissions: Contents を Read and write。ほかは No access。
   - 作成後、自分のアカウントの `hayapo/homepage-monorepo` だけにインストールする。
   - Client ID と、生成した Client secret を控える。
3. **読み取り用トークン**: fine-grained PAT を作り、Repository access を「Public repositories (read-only)」にする。
4. **secret を入れる**
   ```sh
   cd apps/admin
   npx wrangler secret put GITHUB_APP_CLIENT_ID
   npx wrangler secret put GITHUB_APP_CLIENT_SECRET
   npx wrangler secret put GITHUB_READ_TOKEN
   npx wrangler secret put COOKIE_KEY   # 32文字以上のランダムな文字列（例: openssl rand -base64 48）
   npx wrangler secret put ACCESS_ALLOWED_EMAIL   # Access の Policy に入れたメールアドレス
   ```
5. **Cloudflare Access**（Zero Trust）
   - Settings → Authentication で GitHub をログイン方法に追加し、ワンタイムコードは無効にする。
   - Access → Applications で `admin.hayapo.dev` 全体を対象に Self-hosted アプリケーションを作る。Policy は Include に自分のメールアドレス、Require に Login Method = GitHub。Session Duration は 24h。
   - アプリケーションの AUD タグとチームのドメインを、`wrangler.jsonc` の `ACCESS_AUD`・`ACCESS_TEAM_DOMAIN`（例: `<team>.cloudflareaccess.com`）に書く。許可するメールアドレスは公開リポジトリに載せないため、`wrangler.jsonc` には書かず、上の `ACCESS_ALLOWED_EMAIL` の secret で入れる。値は、Access が受け取る GitHub のプライマリのメールアドレスと同じにする。
   - どれかが空だと、Worker はすべてのリクエストに 404 を返します（fail closed）。
6. **デプロイ**は GitHub Actions が行う（設定は `apps/blog/README.md` の「デプロイ（GitHub Actions）」）。デプロイのたびに D1 の migration を先に流します。
   - push してもビルドが始まらないときは、GitHub の https://github.com/settings/installations で、Cloudflare Workers and Pages の App が `homepage-monorepo` にアクセスできるかを確かめる（Only select repositories の場合は、このリポジトリを選ぶ）。
   - Worker の名前は `wrangler.jsonc` の `name`（`blog-admin`）と同じにする。

## 開発

```sh
pnpm --filter admin exec wrangler d1 migrations apply DB --local   # 初回だけ
pnpm --filter admin dev      # http://localhost:5175/ （Access の検証は開発時だけ省略）
pnpm --filter admin test     # vitest
```

開発サーバーでは `GITHUB_READ_TOKEN` がなくても、認証なしで GitHub を読んで一覧を出します（GitHub の制限は1時間60回）。制限をゆるめたいときは、`apps/admin/.dev.vars` に `GITHUB_READ_TOKEN=<読み取り用トークン>` を書きます。本番ではトークンがないと GitHub に送りません。

本番の Worker バンドルにエディタ（CodeMirror と Shiki）が入っていないことは、ビルド後に `grep -c "EditorView\|createHighlighter" apps/admin/dist/index.js` が 0 になることで確かめます。`app/islands/Editor.tsx` の `import()` は `SERVER ? … : import(…)` の形のまま置いてください。関数に包むと、バンドラがサーバー側に取り込みます。

D1 と R2 を使う画面を手元で確かめるときは、`pnpm --filter admin build` のあと `wrangler dev` を使います（D1 と R2 はローカルのエミュレーション）。Access の検証は本番ビルドでは省略されないので、`wrangler dev` では `cf-access-jwt-assertion` が必要です。

## 注意

- migration は追加だけにします。D1 の migration はロールバックで戻りません。
- 公開中の記事の slug は変えられません。変えたいときは、非公開に戻してから新しい slug で公開します。
- 脚注の定義は1行で書きます（複数行の定義は Live Preview では1行目だけ表示されます）。
