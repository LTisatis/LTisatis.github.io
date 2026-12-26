import { readFile } from "node:fs/promises";
import path from "node:path";
import { imageMetadata } from "astro/assets/utils";
import { visit } from "unist-util-visit";

// Astro handles imported images. Markdown paths under public/ are plain <img>s.
export function rehypePublicImages() {
	const root = path.resolve("public");
	return async (tree, file) => {
		const pending = [];
		visit(tree, "element", ({ tagName, properties }) => {
			if (tagName !== "img" || typeof properties.src !== "string") return;
			const { src } = properties;
			if (!src.startsWith("/") || src.startsWith("//")) return;
			properties.loading ??= "lazy";
			properties.decoding ??= "async";
			if (properties.width || properties.height) return;
			let pathname;
			try {
				pathname = decodeURIComponent(src.split(/[?#]/, 1)[0]);
			} catch {
				file.message(`无法解析图片路径 ${src}`);
				return;
			}
			const source = path.resolve(root, `.${pathname}`);
			if (!source.startsWith(root + path.sep)) return;
			pending.push(
				readFile(source)
					.then((bytes) => imageMetadata(bytes, src))
					.then(({ width, height }) => {
						properties.width = width;
						properties.height = height;
					})
					.catch(() => file.message(`无法读取图片尺寸 ${src}`)),
			);
		});
		await Promise.all(pending);
	};
}
