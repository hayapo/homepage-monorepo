import { blogUrl } from "../../lib/url";

export function Footer() {
	return (
		<footer class="text-secondary p-4 md:grid md:grid-cols-12">
			<div class="border-t border-gray-6 max-w-2xl md:col-span-5 md:col-start-5 md:col-end-13">
				<div class="mt-4 flex flex-col gap-2 md:flex-row md:gap-0 md:justify-between">
					<a
						href={blogUrl("/")}
						class=" text-primary underline decoration-gray-7 underline-offset-4 hover:text-hover md:col-start-5"
					>
						hayapo.log()
					</a>
					<p class="w-fit whitespace-nowrap">
						© {new Date().getFullYear()} hayapo
					</p>
				</div>
			</div>
		</footer>
	);
}
