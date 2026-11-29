import { createRoute } from "honox/factory";
import { BrandIcon } from "../components/BrandIcon";
import { languages, MAX_LEVEL } from "../lib/languages";
import { socials } from "../lib/socials";

const CHARS_PER_LEVEL = 3;

const longestName = Math.max(
	...[...languages, ...socials].map((x) => x.name.length),
);
const twoColumnStyle = `grid-template-columns: calc(2rem + ${longestName}ch) auto`;
const twoColumnClass = "grid w-fit gap-x-16 gap-y-2 sm:gap-x-24 md:gap-x-32";

export default createRoute((c) =>
	c.render(
		<div class="flex flex-col gap-8 pt-2 md:gap-[clamp(1.5rem,calc((100svh-43rem)/2),4rem)]">
			<section class="flex flex-col gap-3">
				<h2 class="text-xl font-bold">
					<span class="text-green-11">$</span> whoami
				</h2>
				<div class="flex w-full items-center gap-6">
					<img
						src="/profile_square.webp"
						alt="hayapo"
						width={192}
						height={192}
						class="size-24 shrink-0 rounded-full border border-gray-6 sm:size-32"
					/>
					<div class="flex min-w-0 flex-col gap-2">
						<p class="text-2xl font-bold">hayapo</p>
						<p class="text-secondary">
							Webエンジニアです。TypeScriptとJavaScriptをメインに使用しています。
						</p>
						<p class="text-secondary">
							好きなものはコーヒーと読書とハロー！プロジェクトです
						</p>
					</div>
				</div>
			</section>

			<section class="flex flex-col gap-3">
				<h2 class="text-xl font-bold">
					<span class="text-green-11">$</span> ls ~/languages{" "}
					<span class="text-secondary">&&</span> show-level
				</h2>
				<table class={twoColumnClass} style={twoColumnStyle}>
					<thead class="contents">
						<tr class="contents text-left text-sm text-secondary">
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
					<span class="text-green-11">$</span> ls ~/socials
				</h2>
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
