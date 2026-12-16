<script lang="ts">
  import { onMount } from "svelte";
  import I18nKey from "../i18n/i18nKey";
  import { i18n } from "../i18n/translation";
  import type { PostForList } from "../utils/content-utils";
  import { getPostUrlBySlug, getTagUrl, url } from "../utils/url-utils";

  export let tags: string[] = [];
  export let categories: string[] = [];
  export let sortedPosts: PostForList[] = [];

  const toDate = (d: Date | string) => (d instanceof Date ? d : new Date(d));
  const dayMs = 86_400_000;
  const archiveUrl = url("/archive/");

  let search = "";
  let today = Date.now();

  onMount(() => {
    const syncLocation = () => {
      search = window.location.search;
      today = Date.now();
    };

    syncLocation();
    window.addEventListener("popstate", syncLocation);
    document.addEventListener("swup:page:view", syncLocation);
    return () => {
      window.removeEventListener("popstate", syncLocation);
      document.removeEventListener("swup:page:view", syncLocation);
    };
  });

  function buildCalendar(posts: PostForList[], now: number) {
    const counts = new Map<string, number>();
    let lastDay = Math.floor(now / dayMs);

    for (const post of posts) {
      const published = toDate(post.data.published);
      if (!Number.isFinite(published.getTime())) continue;
      const key = published.toISOString().slice(0, 10);
      counts.set(key, (counts.get(key) ?? 0) + 1);
      lastDay = Math.max(lastDay, Math.floor(published.getTime() / dayMs));
    }

    return Array.from({ length: 182 }, (_, index) => {
      const date = new Date((lastDay - 181 + index) * dayMs).toISOString().slice(0, 10);
      const count = counts.get(date) ?? 0;
      return { date, count, level: count === 0 ? 0 : Math.min(count + 1, 4) };
    });
  }

  function groupPosts(posts: PostForList[]) {
    const years = new Map<number, PostForList[]>();
    for (const post of posts) {
      const year = toDate(post.data.published).getUTCFullYear();
      const tracks = years.get(year);
      if (tracks) tracks.push(post);
      else years.set(year, [post]);
    }
    return [...years.entries()].sort(([a], [b]) => b - a);
  }

  function monthDay(published: Date | string) {
    const date = toDate(published);
    if (!Number.isFinite(date.getTime())) return "—";
    return date.toISOString().slice(5, 10).replace("-", ".");
  }

  $: params = new URLSearchParams(search);
  $: activeTags = [...new Set([...tags, ...params.getAll("tag")].filter(Boolean))];
  $: activeCategories = [...new Set([...categories, ...params.getAll("category")].filter(Boolean))];
  $: uncategorized = params.has("uncategorized");
  $: filteredPosts = sortedPosts.filter((post) => {
    const category = post.data.category?.trim() ?? "";
    return (
      (!activeTags.length || activeTags.some((tag) => post.data.tags?.includes(tag))) &&
      ((!activeCategories.length && !uncategorized) ||
        activeCategories.includes(category) || (uncategorized && !category))
    );
  });
  $: totalFiltered = filteredPosts.length;
  $: years = groupPosts(filteredPosts);
  $: calendar = buildCalendar(sortedPosts, today);
</script>

<section class="card-base mb-4 panel" aria-label="巡演日历">
  <header class="win-chrome">
    <span class="dots" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
    <span>~/tour-calendar</span>
    <span class="chrome-end">巡演日历 · {sortedPosts.length} 场演出</span>
  </header>
  <div class="calendar-body">
    <div class="tour-heatmap-grid">
      {#each calendar as cell (cell.date)}
        <span class="square hm-{cell.level}" title={`${cell.date} · ${cell.count} 篇`}></span>
      {/each}
    </div>
    <footer class="legend">
      <span>最近 26 周写作频率</span>
      <span class="scale">
        少
        {#each [0, 1, 2, 4] as level}
          <i class="square hm-{level}" aria-hidden="true"></i>
        {/each}
        多
      </span>
    </footer>
  </div>
</section>

<section class="card-base panel" aria-label="曲目单">
  <header class="win-chrome">
    <span class="dots" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
    <span>~/setlist</span>
    <span class="chrome-end">SETLIST · {totalFiltered} 首</span>
  </header>

  <div class="setlist-body">
    {#if activeTags.length || activeCategories.length || uncategorized}
      <div class="filters" aria-label="当前筛选">
        {#each activeCategories as category}
          <span class="chip">{category}</span>
        {/each}
        {#if uncategorized}
          <span class="chip">{i18n(I18nKey.uncategorized)}</span>
        {/if}
        {#each activeTags as tag}
          <span class="chip">#{tag}</span>
        {/each}
        <a class="clear" href={archiveUrl}>查看全部</a>
      </div>
    {/if}

    {#each years as [year, posts] (year)}
      <section class="year-group">
        <h2 class="year-heading">
          <span>{Number.isFinite(year) ? year : "日期未知"}</span>
          <span class="divider" aria-hidden="true"></span>
          <small>{posts.length} 首</small>
        </h2>
        <ol>
          {#each posts as post, index (post.slug)}
            <li class="track">
              <div class="setlist-row">
                <span class="number" aria-hidden="true">{String(index + 1).padStart(2, "0")}.</span>
                <a class="track-title hover:text-[var(--ryo-ink)]" href={getPostUrlBySlug(post.slug)}>
                  {post.data.title}
                </a>
                <span class="setlist-leader" aria-hidden="true"></span>
                <span class="date">{monthDay(post.data.published)}</span>
              </div>
              <div class="track-meta">
                <a
                  class="category"
                  class:technical={post.data.category === "技术笔记"}
                  class:project={post.data.category === "项目复盘"}
                  class:research={post.data.category === "研究手记"}
                  href={post.data.category?.trim()
                    ? `${archiveUrl}?category=${encodeURIComponent(post.data.category.trim())}`
                    : `${archiveUrl}?uncategorized`}
                >{post.data.category?.trim() || i18n(I18nKey.uncategorized)}</a>
                {#each post.data.tags ?? [] as tag}
                  <a class="pill-tag" href={getTagUrl(tag)}>#{tag}</a>
                {/each}
              </div>
            </li>
          {/each}
        </ol>
      </section>
    {:else}
      <p class="empty">暂无曲目</p>
    {/each}
  </div>
</section>

<style>
  .panel {
    --muted: var(--text-60, #727784);
    --rule: color-mix(in srgb, currentColor 20%, transparent);
    --blue: var(--ryo-ink, #43739a);
    --mono: ui-monospace, SFMono-Regular, Consolas, monospace;
    overflow: hidden;
  }

  .win-chrome, .legend, .scale, .dots, .year-heading, .filters, .track-meta {
    display: flex;
    align-items: center;
  }

  .win-chrome {
    flex-wrap: wrap;
    gap: .4rem .65rem;
    padding: .75rem 1rem;
    border-bottom: 1px solid var(--rule);
    color: var(--muted);
    font: .75rem/1.4 var(--mono);
  }

  .chrome-end, .clear { margin-inline-start: auto; }
  .dots, .scale { gap: .25rem; }
  .dots i { width: 8.5px; height: 8.5px; border-radius: 50%; background: #f28cb8; }
  .dots i:nth-child(2) { background: #f5c842; }
  .dots i:nth-child(3) { background: #6f8fe0; }
  .dots i:nth-child(4) { background: #ec5f5a; }

  .calendar-body, .setlist-body { padding: clamp(.85rem, 3vw, 1.5rem); }
  .tour-heatmap-grid {
    display: grid;
    grid-auto-flow: column;
    grid-template: repeat(7, auto) / repeat(26, minmax(0, 1fr));
    gap: clamp(2px, .45vw, 5px);
  }

  .square { display: block; aspect-ratio: 1; border-radius: 2px; }
  .hm-0 { background: var(--surface-2); }
  .hm-1 { background: color-mix(in srgb, var(--bocchi) 28%, var(--surface)); }
  .hm-2 { background: color-mix(in srgb, var(--bocchi) 52%, var(--surface)); }
  .hm-3 { background: color-mix(in srgb, var(--bocchi) 76%, var(--surface)); }
  .hm-4 { background: var(--bocchi); }
  .legend { margin-top: .8rem; justify-content: space-between; flex-wrap: wrap; gap: .5rem; }
  .legend, .year-heading small, .empty { font-size: .8rem; color: var(--muted); }
  .scale .square { width: .72rem; }

  .filters, .track-meta { flex-wrap: wrap; gap: .35rem .45rem; }
  .filters { padding-bottom: 1rem; font-size: .85rem; }
  .clear { color: var(--blue); text-decoration: underline; }
  .chip, .category, .pill-tag {
    max-width: 100%;
    padding: .12rem .5rem;
    border-radius: .45rem;
    background: color-mix(in srgb, currentColor 7%, transparent);
    font-size: .76rem;
    line-height: 1.5;
    white-space: normal;
    overflow-wrap: anywhere;
  }

  .year-group + .year-group { margin-top: 1.5rem; }
  .year-heading { gap: .75rem; color: var(--blue); font: 700 1.4rem/1.4 var(--mono); }
  .divider { flex: 1; border-bottom: 1px dashed var(--rule); }
  .year-heading small { font-weight: 400; }
  ol { list-style: none; padding: 0; margin: .35rem 0 0; }
  .track { --indent: 3em; padding-block: .65rem; }
  .setlist-row { display: flex; align-items: baseline; min-width: 0; }
  .number { flex: 0 0 var(--indent); }
  .number, .date { font-family: var(--mono); color: var(--muted); }
  .date { flex: none; font-size: .85rem; }
  .track-title { min-width: 0; font-weight: 700; overflow-wrap: anywhere; }
  .track-title:hover, .pill-tag:hover { color: var(--blue); }
  .setlist-leader { flex: 1 0 .5rem; margin-inline: .5rem; border-bottom: 1px dotted var(--rule); }
  .track-meta { margin: .35rem 0 0 var(--indent); }
  .category { font-weight: 600; }
  .technical, .chip { color: var(--blue); background: color-mix(in srgb, var(--blue) 13%, transparent); }
  .project { color: #1d1a24; background: #f5c842; }
  .research { color: var(--bocchi-ink); background: var(--bocchi-soft); }
  .pill-tag:hover, .category:hover { text-decoration: underline; }
</style>
