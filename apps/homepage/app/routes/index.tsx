import { createRoute } from "honox/factory";
import { BrandIcon } from "../components/BrandIcon";
import { languages, MAX_LEVEL } from "../lib/languages";
import { blogURL, socials } from "../lib/socials";

/** 習熟度バーで、習熟度1あたりに使う文字数 */
const CHARS_PER_LEVEL = 3;

// languages と socials で1列目の幅をそろえ、2列目（バーと @id）の左端を合わせる。
// 幅はアイコン（1.25rem）+ 間隔（0.75rem）+ 一番長い名前の文字数
const longestName = Math.max(
	...[...languages, ...socials].map((x) => x.name.length),
);
const twoColumnStyle = `grid-template-columns: calc(2rem + ${longestName}ch) auto`;
// 列の間隔。languages の見出しの下線を伸ばす幅（-mr-* / pr-*）も、これとそろえる
const twoColumnClass = "grid w-fit gap-x-16 gap-y-2 sm:gap-x-24 md:gap-x-32";

export default createRoute((c) =>
	c.render(
		// セクション間の間隔は、md 以上では画面の高さに余裕があるほど広げる（24〜64px）。md 未満は 32px 固定。
		// shortcut: 43.5rem はヘッダー・フッター・中身を足した高さ（約 696px）の手計算。中身が増えたら直す
		<div class="flex flex-col gap-8 pt-2 md:gap-[clamp(1.5rem,calc((100svh-43.5rem)/2),4rem)]">
			<section class="flex flex-col items-start gap-6">
				<div class="flex w-full items-center gap-6">
					<img
						src="/profile_square.webp"
						alt="hayapo"
						width={192}
						height={192}
						class="size-24 shrink-0 rounded-full border border-gray-6 sm:size-32"
					/>
					<div class="flex min-w-0 flex-col gap-2">
						<h2 class="text-2xl font-bold">hayapo</h2>
						<p class="text-secondary">
							Webエンジニアです。TypeScriptとJavaScriptをメインに使用しています。
						</p>
						<p class="text-secondary">
							好きなものはコーヒーと読書とハロー！プロジェクトです
						</p>
					</div>
				</div>
				<a
					href={blogURL}
					class="rounded-sm border border-gray-6 px-4 py-2 transition-colors hover:border-green-8 hover:bg-green-4 hover:text-green-12 focus-visible:border-green-8 focus-visible:bg-green-4 focus-visible:text-green-12"
				>
					<span class="text-green-11">$</span> cd ~/blog →
				</a>
			</section>

			<section class="flex flex-col gap-3">
				<h2 class="text-xl font-bold">
					<span class="text-green-11">##</span> languages
				</h2>
				{/* table の意味は保ったまま、列の間隔は grid の gap で空ける */}
				<table class={twoColumnClass} style={twoColumnStyle}>
					<thead class="contents">
						<tr class="contents text-left text-sm text-secondary">
							{/* 下線を gap の上までつなげるため、負の margin で右へ伸ばす（伸ばす幅は twoColumnClass の gap-x とそろえる） */}
							<th class="-mr-16 border-b border-gray-6 pr-16 pb-1.5 sm:-mr-24 sm:pr-24 md:-mr-32 md:pr-32 font-normal">
								language
							</th>
							<th class="border-b border-gray-6 pb-1.5 font-normal">level</th>
						</tr>
					</thead>
					<tbody class="contents">
						{languages.map((lang) => {
							const level = Math.min(Math.max(lang.level, 0), MAX_LEVEL);
							return (
								<tr class="contents">
									<td>
										<span class="flex items-center gap-3">
											<BrandIcon
												icon={lang.icon}
												monochrome={lang.monochrome}
											/>
											{lang.name}
										</span>
									</td>
									<td>
										{/* █ と ░ はフォントが分かれて高さがずれるので、同じ網掛け系の ▓ と ░ を使う。
										    網掛けの文字はフォントの上下いっぱいまで塗られるので、縦だけ縮めて英字の高さに合わせる */}
										<span
											role="img"
											aria-label={`level ${level}/${MAX_LEVEL}`}
											class="inline-block scale-y-70"
										>
											<span class="text-green-11" aria-hidden="true">
												{"▓".repeat(level * CHARS_PER_LEVEL)}
											</span>
											<span class="text-gray-8" aria-hidden="true">
												{"░".repeat((MAX_LEVEL - level) * CHARS_PER_LEVEL)}
											</span>
										</span>
									</td>
								</tr>
							);
						})}
					</tbody>
				</table>
			</section>

			<section class="flex flex-col gap-3">
				<h2 class="text-xl font-bold">
					<span class="text-green-11">##</span> socials
				</h2>
				{/* 列の幅と間隔は languages の表と共通。行はリンクの箱を残すため subgrid にする */}
				<ul class={twoColumnClass} style={twoColumnStyle}>
					{socials.map((s) => (
						<li class="col-span-2 grid grid-cols-subgrid">
							<a
								href={s.url}
								target="_blank"
								rel="noopener noreferrer"
								class="group col-span-2 grid grid-cols-subgrid items-center rounded-sm"
							>
								<span class="flex items-center gap-3">
									<BrandIcon icon={s.icon} monochrome={s.monochrome} />
									{s.name}
								</span>
								<span class="min-w-0 truncate text-secondary underline decoration-gray-7 underline-offset-4 group-hover:text-hover">
									@{s.id}
								</span>
							</a>
						</li>
					))}
				</ul>
			</section>
		</div>,
	),
);
