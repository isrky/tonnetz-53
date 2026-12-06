<script lang="ts">
	// Şekli SVG ya da PNG olarak indirir. Rapor ve poster şekilleri buradan üretilir.
	import FileImage from '@lucide/svelte/icons/file-image';
	import ImageIcon from '@lucide/svelte/icons/image';
	import { m } from '#lib/paraglide/messages.js';
	import { downloadPng, downloadSvg } from '#lib/export.js';

	let { svg, name }: { svg: SVGSVGElement | undefined; name: string } = $props();
</script>

<div class="join" role="group" aria-label={m.export_label()}>
	<button
		class="btn join-item btn-sm"
		disabled={!svg}
		onclick={() => svg && downloadSvg(svg, name)}
	>
		<FileImage class="size-4" aria-hidden="true" />
		{m.export_svg()}
	</button>
	<button
		class="btn join-item btn-sm"
		disabled={!svg}
		onclick={() => svg && downloadPng(svg, name)}
	>
		<ImageIcon class="size-4" aria-hidden="true" />
		{m.export_png()}
	</button>
</div>
