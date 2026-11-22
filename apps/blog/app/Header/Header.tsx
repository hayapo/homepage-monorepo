import { useRequestContext } from "hono/jsx-renderer";
import { blogUrl } from "../lib/url";

export const Header = () => {
	const blogTitle = "hayapo.log()";
	const c = useRequestContext();
	const isHome =
		c.req.path.replace(/\/$/, "") === blogUrl("/").replace(/\/$/, "");
	return (
		<header class="flex h-(--header-height) bg-background px-4 md:grid md:grid-cols-12">
			<div class="h-full flex justify-between items-center md:col-start-5 md:col-end-auto">
				{isHome ? (
					<h1 class="text-(length:--header-font-size) font-(--header-font-weight) font-mono">
						{blogTitle}
					</h1>
				) : (
					<a
						href={blogUrl("/")}
						class="relative inline-block text-(length:--header-font-size) font-(--header-font-weight) rounded-sm font-mono md:after:absolute md:after:inset-x-0 md:after:bottom-0 md:after:h-0.5 md:after:origin-left md:after:scale-x-0 md:after:bg-green-6 md:after:transition-transform md:after:duration-300 md:hover:after:scale-x-100"
					>
						{blogTitle}
					</a>
				)}
			</div>
		</header>
	);
};
