import assert from "node:assert/strict";
import test from "node:test";
import { rehypePublicImages } from "../src/plugins/rehype-public-images.mjs";

async function render(...images) {
	const children = images.map(properties => ({ type: "element", tagName: "img", properties, children: [] }));
	const messages = [];
	await rehypePublicImages()({ type: "root", children }, { message: text => messages.push(text) });
	return messages;
}

test("Markdown images reserve space before loading, including SVG dimensions in points", async () => {
	const png = { src: "/media/avatar.png?v=1", alt: "头像" };
	const svg = { src: "/images/ai-language-readability/overview_draft.svg" };
	assert.deepEqual(await render(png, svg), []);
	assert.deepEqual([png.width, png.height], [482, 476]);
	assert.deepEqual([svg.width, svg.height], [291, 588]);
	for (const image of [png, svg]) {
		assert.equal(image.loading, "lazy");
		assert.equal(image.decoding, "async");
	}
	assert.equal(png.alt, "头像");
});

test("explicit dimensions and loading preferences survive and non-public sources are left to Astro", async () => {
	const images = [
		{ src: "/media/avatar.png", width: 80, height: 80, loading: "eager", decoding: "sync" },
		{ src: "./local.png" },
		{ src: "https://example.com/image.jpg" },
		{ src: "//example.com/image.jpg" },
	];
	const before = structuredClone(images);
	assert.deepEqual(await render(...images), []);
	assert.deepEqual(images, before);
});

test("unavailable metadata leaves a usable image URL and a build diagnostic", async () => {
	const image = { src: "/images/does-not-exist.png" };
	const messages = await render(image);
	assert.equal(messages.length, 1);
	assert.equal(image.src, "/images/does-not-exist.png");
	assert.equal(image.width, undefined);
});
