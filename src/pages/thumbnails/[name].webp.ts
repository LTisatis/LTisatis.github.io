import type { APIRoute } from "astro";
import sharp from "sharp";

// Generate the small display copies during the static build. Keep the originals
// available for desktop portraits, animation assets and shared avatar links.
export function getStaticPaths() {
	return [
		{ name: "avatar", file: "avatar.png", width: 240 },
		{ name: "tile", file: "scene/1.jpg", width: 480 },
		{ name: "yasuna", file: "yasuna-hands.png", width: 320 },
		{ name: "sonya", file: "sonya-hands.png", width: 320 },
	].map(({ name, file, width }) => ({ params: { name }, props: { file, width } }));
}

export const GET: APIRoute = async ({ props }) => {
	const image = await sharp(`public/media/${props.file}`)
		.resize({ width: props.width, withoutEnlargement: true })
		.webp({ quality: 86 })
		.toBuffer();
	return new Response(new Uint8Array(image), {
		headers: { "Content-Type": "image/webp" },
	});
};
