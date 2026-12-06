<script lang="ts">
	// Bir defter hücresi: açıklama (markdown) ya da kod, kayıtlı çıktı ve şekil.
	import CodeBlock from '#lib/components/CodeBlock.svelte';
	import { figureUrl } from '#lib/code/notebooks.js';
	import { pick, type Cell } from '#lib/code/types.js';
	import { m } from '#lib/paraglide/messages.js';

	type Props = { cell: Cell };
	let { cell }: Props = $props();
</script>

{#if cell.type === 'md'}
	<div id="hucre-{cell.id}" class="flex scroll-mt-6 flex-col gap-2 pt-4 first:pt-0">
		{#if cell.heading && cell.heading.level > 1}
			<h2 tabindex="-1" class="font-display text-2xl font-semibold outline-none">
				{pick(cell.heading)}
			</h2>
		{/if}
		<!-- İçerik depodaki defterlerden gelir ve dışa aktarımda HTML'e çevrilir (ham HTML kaçışlanır). -->
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		<div class="prose max-w-prose text-base-content">{@html pick(cell.html)}</div>
	</div>
{:else}
	<div class="flex flex-col gap-2">
		{#if cell.setup}
			<details class="collapse-arrow collapse border-[1.5px] border-base-content bg-base-100">
				<summary class="collapse-title font-semibold">{m.kod_setup_summary()}</summary>
				<div class="collapse-content min-w-0">
					<CodeBlock lines={cell.lines} label={m.kod_cell_code_label({ n: cell.n })} />
				</div>
			</details>
		{:else}
			<p class="font-mono text-sm text-base-content/70 tabular-nums">
				{m.kod_input({ n: cell.n })}
			</p>
			<CodeBlock lines={cell.lines} label={m.kod_cell_code_label({ n: cell.n })} />
		{/if}
		{#each cell.outputs as output, i (i)}
			{#if output.type === 'text'}
				<p class="font-mono text-sm text-base-content/70">{m.kod_output()}</p>
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<pre
					class="max-h-96 max-w-full overflow-auto border-l-[6px] border-base-content bg-base-100 px-4 py-3 font-mono text-sm leading-6 tabular-nums"
					role="region"
					aria-label={m.kod_output_label({ n: cell.n })}
					tabindex="0">{output.text.trimEnd()}</pre>
			{:else}
				<figure class="border-[1.5px] border-base-content bg-base-100 p-2">
					<img
						src={figureUrl(output.file)}
						alt={pick(output.alt)}
						width={output.width}
						height={output.height}
						loading="lazy"
						class="mx-auto h-auto max-w-full object-contain"
					/>
				</figure>
			{/if}
		{/each}
	</div>
{/if}
