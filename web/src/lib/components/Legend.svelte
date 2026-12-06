<script lang="ts">
	// Majör ve minör üçgenlerin gösterimi. Yön ve desen, renkten bağımsız okunur.
	import { m } from '#lib/paraglide/messages.js';

	const uid = $props.id();
</script>

<ul class="flex flex-wrap gap-x-6 gap-y-2 text-sm">
	<li class="flex items-center gap-2">
		<svg viewBox="0 0 24 22" class="h-5 w-6 shrink-0" aria-hidden="true">
			<polygon points="12,1 23,21 1,21" class="fill-primary stroke-base-content/60 stroke-1" />
		</svg>
		{m.legend_major()}
	</li>
	<li class="flex items-center gap-2">
		<svg viewBox="0 0 24 22" class="h-5 w-6 shrink-0" aria-hidden="true">
			<defs>
				<pattern
					id="{uid}-hatch"
					width="4"
					height="4"
					patternUnits="userSpaceOnUse"
					patternTransform="rotate(45)"
				>
					<line x1="0" y1="0" x2="0" y2="4" class="stroke-secondary stroke-[3]" />
				</pattern>
			</defs>
			<polygon
				points="1,1 23,1 12,21"
				fill="url(#{uid}-hatch)"
				class="stroke-base-content/60 stroke-1"
			/>
		</svg>
		{m.legend_minor()}
	</li>
</ul>
