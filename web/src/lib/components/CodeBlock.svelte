<script lang="ts" module>
	// Belirteç türü -> sınıflar. Anahtar sözcükler kalın, yorumlar ve docstring'ler eğiktir.
	// Böylece renk tek başına anlam taşımaz.
	const TOKEN_CLASS: Record<string, string> = {
		k: 'font-semibold text-primary',
		d: 'font-bold',
		b: 'text-primary',
		s: 'text-secondary',
		m: 'text-secondary',
		t: 'text-base-content/70 italic',
		c: 'text-base-content/70 italic'
	};
</script>

<script lang="ts">
	// Python kodunu belirteçlerden çizer. Belirteçler math/export_code.py tarafından üretilir.
	// Bağlantılı adlar tanımın kaynak sayfasına gider.
	import Check from '@lucide/svelte/icons/check';
	import Copy from '@lucide/svelte/icons/copy';
	import { onMount } from 'svelte';
	import { lineText, type Line } from '#lib/code/types.js';
	import { refHref } from '#lib/nav.js';
	import { m } from '#lib/paraglide/messages.js';

	type Props = {
		lines: Line[];
		/** Erişilebilir ad. */
		label: string;
		/** Verilirse satır numaraları bu sayıdan başlayarak gösterilir. */
		start?: number;
	};

	let { lines, label, start }: Props = $props();

	const COPIED_MS = 2000;
	let canCopy = $state(false);
	let copied = $state(false);

	onMount(() => {
		canCopy = Boolean(navigator.clipboard);
	});

	async function copy() {
		await navigator.clipboard.writeText(lines.map(lineText).join('\n'));
		copied = true;
		setTimeout(() => (copied = false), COPIED_MS);
	}
</script>

<div class="relative border-[1.5px] border-base-content bg-base-100">
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div class="max-w-full overflow-x-auto" role="region" aria-label={label} tabindex="0">
		<pre class="w-max min-w-full py-3 pr-12 font-mono text-sm leading-6"><code class="flex flex-col"
				>{#each lines as line, i (i)}<span class="flex min-h-6"
						>{#if start !== undefined}<span
								class="sticky left-0 w-12 shrink-0 bg-base-100 pr-3 text-right text-base-content/60 tabular-nums [user-select:none]"
								aria-hidden="true">{start + i}</span
							>{:else}<span class="w-4 shrink-0"></span>{/if}<span class="whitespace-pre"
							>{#each line as token, j (j)}{#if typeof token === 'string'}{token}{:else if token[2]}<a
										href={refHref(token[2])}
										class="link decoration-dotted underline-offset-4 hover:decoration-solid"
										>{token[1]}</a
									>{:else}<span class={TOKEN_CLASS[token[0]]}>{token[1]}</span>{/if}{/each}</span
						></span
					>{/each}</code
			></pre>
	</div>
	{#if canCopy}
		<div class="tooltip absolute tooltip-left top-1 right-1" data-tip={m.kod_copy()}>
			<button
				class="btn btn-square bg-base-100 btn-ghost btn-sm"
				aria-label={m.kod_copy()}
				onclick={copy}
			>
				{#if copied}
					<Check class="size-4" aria-hidden="true" />
				{:else}
					<Copy class="size-4" aria-hidden="true" />
				{/if}
			</button>
		</div>
	{/if}
	<span class="sr-only" aria-live="polite">{copied ? m.kod_copied() : ''}</span>
</div>
