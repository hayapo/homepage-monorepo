import { pages } from "../lib/socials";

export const Header = () => (
	<header class="page-grid h-(--header-height)">
		<div class="col-[content] flex h-full items-center justify-between">
			<h1 class="text-(length:--header-font-size) font-(--header-font-weight)">
				hayapo.dev
			</h1>
			<div class="group relative">
				<button
					type="button"
					popovertarget="cd-prompt-list"
					aria-controls="cd-prompt-list"
					aria-label="移動先の一覧"
					class="cd-prompt rounded-sm border border-gray-6 px-2 py-0.5 text-secondary transition-colors hover:border-green-8 hover:bg-green-4 hover:text-green-12 focus-visible:border-green-8 focus-visible:bg-green-4 focus-visible:text-green-12"
				>
					<span aria-hidden="true">
						~ <span class="text-green-11">$</span> cd{" "}
						<span class="motion-safe:animate-pulse">▌</span>
					</span>
				</button>
				<div
					id="cd-prompt-list"
					popover="auto"
					class="cd-prompt-list group-hover:block"
				>
					<ul class="min-w-48 overflow-hidden rounded-sm border border-gray-6 bg-background text-sm shadow-md">
						{pages.map((page) => (
							<li>
								<a
									href={page.url}
									class="flex items-center gap-3 px-3 py-3 pointer-fine:py-1 hover:bg-green-4 hover:text-green-12 focus-visible:bg-green-4 focus-visible:text-green-12"
								>
									<span>{page.name}/</span>
									<span class="ml-auto text-secondary">{page.description}</span>
								</a>
							</li>
						))}
					</ul>
				</div>
			</div>
		</div>
	</header>
);
