import { definePlugin } from "@expressive-code/core";

/**
 * Automatically collapses code blocks longer than `threshold` lines
 * (showing the first `visibleLines` lines) unless the author already
 * configured an explicit `collapse=` meta attribute.
 */
export function pluginAutoCollapse(threshold = 30, visibleLines = 16) {
	return definePlugin({
		name: "Auto Collapse Long Code Blocks",
		hooks: {
			preprocessMetadata({ codeBlock }) {
				if (/\bcollapse=/.test(codeBlock.meta)) return;
				const lineCount = codeBlock.getLines().length;
				if (lineCount > threshold) {
					const collapseExpr = `collapse={${visibleLines + 1}-${lineCount}}`;
					codeBlock.meta = codeBlock.meta
						? `${codeBlock.meta} ${collapseExpr}`
						: collapseExpr;
				}
			},
		},
	});
}
