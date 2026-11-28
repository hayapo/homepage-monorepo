import { pages } from "../lib/socials";

export const Header = () => (
	<header class="page-grid h-(--header-height)">
		<div class="col-[content] flex h-full items-center">
			<h1 class="text-(length:--header-font-size) font-(--header-font-weight)">
				{/* ホバーで、エディターの補完ウィンドウのように配下のページを候補として出す */}
				<span class="group relative inline-block">
					hayapo.dev
					<span class="invisible opacity-0 group-hover:visible group-hover:opacity-100">
						.
					</span>
					<span class="invisible absolute top-full left-0 z-10 pt-0.5 opacity-0 transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
						<ul class="min-w-64 overflow-hidden rounded-sm border border-gray-6 bg-background text-sm font-normal shadow-md">
							{pages.map((page, i) => (
								<li>
									<a
										href={page.url}
										class={`flex items-center gap-3 px-3 py-1 hover:bg-green-4 hover:text-green-12 ${i === 0 ? "bg-green-4 text-green-12" : ""}`}
									>
										<span class="text-green-11" aria-hidden="true">
											ƒ
										</span>
										<span>{page.name}()</span>
										<span class="ml-auto text-secondary">
											{page.description}
										</span>
									</a>
								</li>
							))}
						</ul>
					</span>
				</span>
			</h1>
		</div>
	</header>
);
