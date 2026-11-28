import type { SimpleIcon } from "simple-icons";

export const BrandIcon = ({
	icon,
	monochrome,
}: {
	icon: SimpleIcon;
	monochrome?: boolean;
}) => (
	<svg viewBox="0 0 24 24" class="size-5 shrink-0" aria-hidden="true">
		<path d={icon.path} fill={monochrome ? "currentColor" : `#${icon.hex}`} />
	</svg>
);
