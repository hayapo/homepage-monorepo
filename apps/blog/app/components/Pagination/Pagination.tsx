import { blogUrl } from "../../lib/url";

type Props = {
	currentPage: number;
	hasPrevious: boolean;
	hasNext: boolean;
	basePath?: string;
};

// TODO: 今は前後のページを表示するだけだが、ページが増えたときに最初のページと最後のページに楽に移動できるようにしたい
export function Pagination({ basePath = "/", ...props }: Props) {
	if (props.currentPage === 1 && !props.hasNext) return null;
	return (
		<div className="flex gap-4 justify-center items-center">
			{props.hasPrevious && (
				<PagenationLink num={props.currentPage - 1} basePath={basePath} />
			)}
			<div className="font-extrabold text-xl text-green-6">
				{props.currentPage}
			</div>
			{props.hasNext && (
				<PagenationLink num={props.currentPage + 1} basePath={basePath} />
			)}
		</div>
	);
}

function PagenationLink({ num, basePath }: { num: number; basePath: string }) {
	return (
		<a
			className="text-secondary hover:text-hover text-lg"
			href={blogUrl(num === 1 ? basePath : `${basePath}page/${num}/`)}
		>
			{num}
		</a>
	);
}
