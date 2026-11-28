import type { NotFoundHandler } from "hono";

const handler: NotFoundHandler = (c) => {
	c.status(404);
	return c.render(
		<div className="page-grid">
			<p className="col-[content]">404 Not Found</p>
		</div>,
	);
};

export default handler;
