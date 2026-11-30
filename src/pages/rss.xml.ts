import rss from "@astrojs/rss";
import { getSortedPosts } from "@utils/content-utils";
import { url } from "@utils/url-utils";
import type { APIContext } from "astro";
import MarkdownIt from "markdown-it";
import sanitizeHtml from "sanitize-html";
import { siteConfig } from "@/config";

const parser = new MarkdownIt();

function stripInvalidXmlChars(str: string): string {
	return str.replace(
		// biome-ignore lint/suspicious/noControlCharactersInRegex: https://www.w3.org/TR/xml/#charsets
		/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F\uFDD0-\uFDEF\uFFFE\uFFFF]/g,
		"",
	);
}

function absolutizeImageUrls(html: string, siteUrl: string, postPath: string): string {
	const base = new URL(postPath, siteUrl);
	return html.replace(/(<img\b[^>]*\bsrc=["'])([^"']+)(["'])/gi, (_m, pre, src, post) => {
		if (/^(https?:|data:)/i.test(src)) {
			return `${pre}${src}${post}`;
		}
		try {
			const abs = new URL(src, base).toString();
			return `${pre}${abs}${post}`;
		} catch {
			return `${pre}${src}${post}`;
		}
	});
}

export async function GET(context: APIContext) {
	const blog = await getSortedPosts();
	const siteUrl = (context.site ?? new URL("https://lannokaede.github.io/")).toString();

	return rss({
		title: siteConfig.title,
		description: siteConfig.subtitle || "No description",
		site: siteUrl,
		items: blog.map((post) => {
			const content =
				typeof post.body === "string" ? post.body : String(post.body || "");
			const cleanedContent = stripInvalidXmlChars(content);
			const postLink = url(`/posts/${post.slug}/`);
			const sanitized = sanitizeHtml(parser.render(cleanedContent), {
				allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img"]),
			});
			return {
				title: post.data.title,
				pubDate: post.data.published,
				description: post.data.description || "",
				link: postLink,
				categories: post.data.tags || [],
				content: absolutizeImageUrls(sanitized, siteUrl, postLink),
			};
		}),
		customData: `<language>${siteConfig.lang.replace("_", "-")}</language>`,
	});
}
