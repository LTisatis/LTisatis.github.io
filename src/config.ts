import type {
	ExpressiveCodeConfig,
	LicenseConfig,
	NavBarConfig,
	ProfileConfig,
	SiteConfig,
} from "./types/config";
import { LinkPreset } from "./types/config";
import blog from "../blog.config.json";
export const siteConfig: SiteConfig = {
	title: blog.title,
	subtitle: blog.subtitle,
	lang: "zh_CN",
	themeColor: { hue: 350, fixed: true },
	banner: {
		enable: true,
		src: "",
		position: "center",
		credit: { enable: false, text: "", url: "" },
	},
	toc: { enable: true, depth: 2 },
	favicon: [{ src: "/favicon.svg", sizes: "any" }],
};
export const navBarConfig: NavBarConfig = {
	links: [
		LinkPreset.Home,
		LinkPreset.Archive,
		{ name: "友链", url: "/friends/", external: false },
		LinkPreset.About,
		{ name: "RSS", url: "/rss.xml", external: false },
	],
};
export const profileConfig: ProfileConfig = {
	avatar: "/media/avatar.png",
	name: blog.author,
	bio: blog.bio,
	links: [
		...(blog.githubUsername
			? [
					{
						name: "GitHub",
						icon: "fa6-brands:github",
						url: `https://github.com/${blog.githubUsername}`,
					},
				]
			: []),
		...(blog.bilibiliUid
			? [
					{
						name: "B站",
						icon: "fa6-brands:bilibili",
						url: `https://space.bilibili.com/${blog.bilibiliUid}`,
					},
				]
			: []),
	],
};
// The friend-link exchange still publishes the original avatar URL.
export const profileAvatarSrc = profileConfig.avatar === "/media/avatar.png"
	? "/thumbnails/avatar.webp"
	: profileConfig.avatar;
export const licenseConfig: LicenseConfig = {
	enable: false,
	name: "版权所有",
	url: "",
};
export const expressiveCodeConfig: ExpressiveCodeConfig = {
	theme: "github-dark",
};
