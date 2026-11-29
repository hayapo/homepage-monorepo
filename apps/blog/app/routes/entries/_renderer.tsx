import { jsxRenderer } from "hono/jsx-renderer";

export default jsxRenderer(({ children, Layout, ...props }) => {
	return <Layout {...props}>{children}</Layout>;
});
