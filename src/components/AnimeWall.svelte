<script lang="ts">
	interface AnimeItem {
		id: string;
		subjectId?: number;
		title: string;
		originalTitle?: string;
		status: "watching" | "watched" | "wish" | "on_hold" | "dropped";
		watched: number;
		total: number;
		score: number | null;
		bgmScore: number | null;
		cover: string;
		tags: string[];
		note: string;
		url?: string;
		updatedAt?: string;
		source?: string;
	}

	interface Props {
		items: AnimeItem[];
		updatedAt: string;
		source: string;
		"client:only"?: "svelte";
	}

	let { items, updatedAt, source }: Props = $props();

	type Status = AnimeItem["status"];
	type Filter = "all" | Exclude<Status, "dropped">;

	const tabs: { value: Filter; label: string }[] = [
		{ value: "all", label: "全部" },
		{ value: "watching", label: "在看" },
		{ value: "watched", label: "看过" },
		{ value: "wish", label: "想看" },
		{ value: "on_hold", label: "搁置" },
	];

	const badges: Record<Status, { label: string; colors: string }> = {
		watching: { label: "● 在看", colors: "bg-[#f5c842] text-[#1d1a24]" },
		watched: { label: "✓ 看过", colors: "bg-[var(--bocchi-soft)] text-[var(--bocchi-ink)]" },
		wish: { label: "♪ 想看", colors: "bg-[var(--ryo-soft)] text-[var(--ryo-ink)]" },
		on_hold: { label: "搁置", colors: "bg-[var(--surface-2)] text-[var(--ink-muted)]" },
		dropped: { label: "抛弃", colors: "bg-[var(--surface-2)] text-[var(--ink-muted)]" },
	};

	let filter = $state<Filter>("all");
	let query = $state<string>("");
	let keyword: string = $derived(query.trim().toLowerCase());

	let counts: Record<Status, number> = $derived.by(() => {
		const result: Record<Status, number> = { watching: 0, watched: 0, wish: 0, on_hold: 0, dropped: 0 };
		for (const item of items) result[item.status]++;
		return result;
	});

	let episodes: number = $derived(items.reduce((sum, item) => sum + item.watched, 0));
	let visible: AnimeItem[] = $derived(items.filter((item) => {
		if (filter !== "all" && item.status !== filter) return false;
		if (!keyword) return true;
		return [item.title, item.originalTitle ?? "", ...(item.tags || [])]
			.some((value) => value.toLowerCase().includes(keyword));
	}));

	function progressPct(item: AnimeItem): number {
		if (item.total <= 0) return item.status === "watched" ? 100 : 0;
		return Math.min(100, Math.max(0, Math.round(100 * item.watched / item.total)));
	}
</script>

{#snippet dots()}
	<span class="chrome-dots" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
{/snippet}

<section class="flex flex-col gap-4" aria-label="番剧 CD 墙">
	<div class="card-base overflow-hidden">
		<div class="win-chrome flex items-center gap-2 px-4 py-2 font-mono-tech text-xs text-[var(--ink-muted)]">
			{@render dots()}
			<span class="shrink-0">~/anime</span>
			<span class="ml-auto min-w-0 break-words text-right">CD WALL · {source} · {updatedAt}</span>
		</div>

		<div class="flex flex-col gap-4 p-4">
			<dl class="grid grid-cols-3 divide-x divide-[var(--card-border)] rounded-md border border-[var(--card-border)] bg-[var(--surface-2)] text-center">
				{#each [["正在追", counts.watching], ["已看完", counts.watched], ["累计集数", episodes]] as [label, value]}
					<div class="py-3">
						<dt class="text-xs text-[var(--ink-muted)]">{label}</dt>
						<dd class="mt-1 font-mono-tech text-2xl font-bold leading-none tabular-nums text-[var(--ink)]">{value}</dd>
					</div>
				{/each}
			</dl>

			<div class="flex flex-wrap items-center gap-3">
				<div role="group" aria-label="观看状态" class="flex flex-wrap gap-2">
					{#each tabs as tab (tab.value)}
						{#if tab.value === "all" || counts[tab.value] > 0}
							<button
								type="button"
								aria-pressed={filter === tab.value}
								onclick={() => filter = tab.value}
								class="rounded-md border px-3 py-1.5 text-sm {filter === tab.value
									? 'bg-[#f5c842] text-[#1d1a24] font-semibold border-[#1d1a24]'
									: 'bg-[var(--surface-2)] text-[var(--ink)] border-[var(--card-border)] hover:border-[var(--nijika)]'}"
							>{tab.label}</button>
						{/if}
					{/each}
				</div>

				<input
					type="search"
					bind:value={query}
					aria-label="筛选番名或标签"
					placeholder="筛选番名或标签..."
					class="min-w-0 w-full rounded-md border border-[var(--card-border)] bg-[var(--surface-2)] px-3 py-1.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] sm:ml-auto sm:w-56"
				/>
			</div>
		</div>
	</div>

	<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
		{#each visible as it, idx (it.id)}
			<article class="card-base group flex flex-col justify-between overflow-hidden">
				<div class="win-chrome flex items-center gap-2 px-4 py-2 font-mono-tech text-xs text-[var(--ink-muted)]">
					{@render dots()}
					<span>DISC {String(idx + 1).padStart(2, "0")}</span>
					<span class="ml-auto rounded-full border border-[var(--card-border)] px-2 py-0.5 font-semibold {badges[it.status].colors}">
						{badges[it.status].label}
					</span>
				</div>

				<div class="p-4 flex gap-4 items-start flex-1">
					<div class="cd-case shrink-0 w-[92px] sm:w-[100px] aspect-[3/4] relative mr-2">
						<span class="cd-disc" aria-hidden="true"></span>
						<img src={it.cover} alt={it.title} loading={idx < 6 ? "eager" : "lazy"} decoding="async" class="w-full h-full object-cover rounded-[4px] border border-[var(--card-border)] relative z-10" />
					</div>

					<div class="min-w-0 flex-1 flex flex-col gap-1.5">
						<h3 class="font-display font-bold text-base text-[var(--ink)] line-clamp-2">
							{#if it.url}
								<a href={it.url} class="hover:text-[var(--nijika-ink)]">{it.title}</a>
							{:else}
								{it.title}
							{/if}
						</h3>
						{#if it.originalTitle}
							<p class="text-xs text-[var(--ink-muted)] truncate">{it.originalTitle}</p>
						{/if}
						<div class="flex flex-wrap items-center gap-1">
							{#if it.bgmScore}
								<span class="inline-flex items-center gap-1 rounded-[5px] px-1.5 py-0.5 font-mono-tech text-[0.7rem] font-semibold bg-[var(--nijika-soft)] text-[var(--nijika-ink)] border border-[var(--card-border)]">★ BGM {it.bgmScore}</span>
							{/if}
							{#if it.score}
								<span class="inline-flex items-center gap-1 rounded-[5px] px-1.5 py-0.5 font-mono-tech text-[0.7rem] font-semibold bg-[var(--bocchi-soft)] text-[var(--bocchi-ink)] border border-[var(--card-border)]">我的 {it.score}</span>
							{/if}
							{#each (it.tags || []).slice(0, 3) as tag}
								<span class="rounded-[5px] px-1.5 py-0.5 font-mono-tech text-[0.68rem] bg-[var(--surface-2)] text-[var(--ink)] border border-[var(--card-border)]">#{tag}</span>
							{/each}
						</div>
						{#if it.note}
							<p class="text-xs leading-relaxed text-[var(--ink-muted)] line-clamp-2 mt-0.5">{it.note}</p>
						{/if}
					</div>
				</div>

				<footer class="px-4 py-3 border-t border-dashed border-[var(--line-divider)] bg-[var(--surface-2)]/40">
					<div class="mb-1.5 flex justify-between font-mono-tech text-[0.7rem] text-[var(--ink-muted)]">
						<span>EP {it.watched} / {it.total || "?"}</span>
						<span>{progressPct(it)}%</span>
					</div>
					<div aria-hidden="true" class="h-2 w-full rounded-full bg-[var(--surface-2)] border border-[var(--card-border)] overflow-hidden">
						<div class="h-full rounded-full bg-[#f5c842]" style:width={`${progressPct(it)}%`}></div>
					</div>
				</footer>
			</article>
		{:else}
			<p class="card-base p-6 text-center text-sm text-[var(--ink-muted)] md:col-span-2">没有符合条件的番剧。</p>
		{/each}
	</div>
</section>

<style>
	.chrome-dots {
		display: inline-flex;
		flex-shrink: 0;
		gap: 5px;
	}

	.chrome-dots i {
		width: 8.5px;
		height: 8.5px;
		border-radius: 50%;
		background: #f5c842;
	}

	.chrome-dots i:first-child { background: #f28cb8; }
	.chrome-dots i:nth-child(3) { background: #6f8fe0; }
	.chrome-dots i:last-child { background: #ec5f5a; }

	.cd-case {
		isolation: isolate;
	}

	.cd-disc {
		position: absolute;
		top: 50%;
		right: -3px;
		width: 96%;
		aspect-ratio: 1;
		border: 1px solid #898591;
		border-radius: 50%;
		background:
			repeating-radial-gradient(circle, transparent 0 3px, #403c501a 3px 4px),
			conic-gradient(from 28deg, #b1adbf, #f8df97, #d9edf0, #a5a2af, #efd7e6, #b1adbf);
		transform: translateY(-50%);
		transition: transform 220ms ease-out;
	}

	.group:hover .cd-disc,
	.group:focus-within .cd-disc {
		transform: translate(14px, -50%);
	}

	@media (prefers-reduced-motion: reduce) {
		.cd-disc { transition: none; }
	}
</style>