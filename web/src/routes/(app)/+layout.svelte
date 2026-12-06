<script lang="ts">
	// Ortak kabuk: üst çubuk, sayfa listesi, tema, ses ve dil denetimleri.
	import House from '@lucide/svelte/icons/house';
	import Languages from '@lucide/svelte/icons/languages';
	import Menu from '@lucide/svelte/icons/menu';
	import Moon from '@lucide/svelte/icons/moon';
	import Presentation from '@lucide/svelte/icons/presentation';
	import Sun from '@lucide/svelte/icons/sun';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import VolumeX from '@lucide/svelte/icons/volume-x';
	import X from '@lucide/svelte/icons/x';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, locales, localizeHref, setLocale } from '#lib/paraglide/runtime.js';
	import { player } from '#lib/audio.svelte.js';
	import { href, pages, resolvePath } from '#lib/nav.js';
	import { prefs } from '#lib/prefs.svelte.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const offline = __OFFLINE__;
	const languageNames = { tr: () => m.language_tr(), en: () => m.language_en() };
	let drawerOpen = $state(false);

	// Yol kimliği (app) grubunu içerir: "/(app)/tonnetz" -> "/tonnetz".
	// Alt sayfalar ("/kod/defter/[slug]") üst sayfanın öğesini etkin gösterir.
	const current = $derived(
		'/' + ((page.route.id ?? '/').replace('/(app)', '').split('/')[1] ?? '')
	);

	function toggleMute() {
		prefs.setMuted(!prefs.muted);
		if (prefs.muted) player.stop();
	}
</script>

<div class="drawer">
	<input id="page-drawer" type="checkbox" class="drawer-toggle" bind:checked={drawerOpen} />
	<div class="drawer-content flex min-h-screen flex-col">
		<a
			href="#icerik"
			class="btn absolute -top-20 left-2 btn-neutral btn-sm focus-visible:top-2"
			onclick={(e) => {
				e.preventDefault();
				document.getElementById('icerik')?.focus();
			}}
		>
			{m.skip_to_content()}
		</a>
		<nav
			class="navbar min-h-14 border-b-[1.5px] border-base-content bg-base-100 p-0"
			aria-label={m.nav_label()}
		>
			<div class="flex-none xl:hidden">
				<label
					for="page-drawer"
					aria-label={m.nav_open()}
					class="drawer-button btn btn-square btn-ghost"
				>
					<Menu class="size-5" aria-hidden="true" />
				</label>
			</div>
			<a
				href={href('/')}
				class="flex h-14 items-center gap-3 pr-4 font-display text-lg font-semibold"
				aria-current={current === '/' ? 'page' : undefined}
			>
				<span
					class="hidden h-14 w-14 place-items-center bg-primary text-2xl font-bold text-primary-content tabular-nums xl:grid"
					aria-hidden="true"
				>
					{pages[0].figure}
				</span>
				{m.site_name()}
			</a>
			<div class="hidden flex-1 xl:block">
				<ul class="menu menu-horizontal gap-1 px-1 text-base">
					{#each pages as p (p.id)}
						<li>
							<a
								href={href(p.id)}
								class={current === p.id ? 'menu-active' : ''}
								aria-current={current === p.id ? 'page' : undefined}
							>
								{p.label()}
							</a>
						</li>
					{/each}
				</ul>
			</div>
			<div class="ml-auto flex flex-none items-center gap-1 pr-2">
				<a href={href('/sunum')} class="btn btn-primary btn-sm max-sm:btn-square">
					<Presentation class="size-4" aria-hidden="true" />
					<span class="max-sm:sr-only">{m.nav_sunum()}</span>
				</a>
				<div
					class="tooltip tooltip-bottom"
					data-tip={prefs.muted ? m.sound_unmute() : m.sound_mute()}
				>
					<button
						class="btn btn-square btn-ghost btn-sm"
						aria-label={prefs.muted ? m.sound_unmute() : m.sound_mute()}
						aria-pressed={prefs.muted}
						onclick={toggleMute}
					>
						{#if prefs.muted}
							<VolumeX class="size-5" aria-hidden="true" />
						{:else}
							<Volume2 class="size-5" aria-hidden="true" />
						{/if}
					</button>
				</div>
				<div
					class="tooltip tooltip-bottom"
					data-tip={prefs.dark ? m.theme_to_light() : m.theme_to_dark()}
				>
					<label class="btn swap btn-square swap-rotate btn-ghost btn-sm">
						<input
							type="checkbox"
							aria-label={prefs.dark ? m.theme_to_light() : m.theme_to_dark()}
							checked={prefs.dark}
							onchange={(e) => prefs.setDark(e.currentTarget.checked)}
						/>
						<Moon class="swap-on size-5" aria-hidden="true" />
						<Sun class="swap-off size-5" aria-hidden="true" />
					</label>
				</div>
				<button
					class="btn btn-ghost btn-sm"
					popovertarget="language-menu"
					style="anchor-name:--language-menu"
					aria-label={m.language_label()}
				>
					<Languages class="size-5" aria-hidden="true" />
					<span class="uppercase">{getLocale()}</span>
				</button>
				<ul
					class="menu dropdown dropdown-end z-1 mt-2 w-40 border-[1.5px] border-base-content bg-base-100 p-1"
					popover
					id="language-menu"
					style="position-anchor:--language-menu"
				>
					{#each locales as locale (locale)}
						<li>
							{#if offline}
								<button
									class={locale === getLocale() ? 'menu-active' : ''}
									onclick={() => setLocale(locale)}
								>
									{languageNames[locale]()}
								</button>
							{:else}
								<a
									href={resolvePath(localizeHref(page.url.pathname, { locale }))}
									hreflang={locale}
									data-sveltekit-reload
									class={locale === getLocale() ? 'menu-active' : ''}
									aria-current={locale === getLocale() ? 'true' : undefined}
								>
									{languageNames[locale]()}
								</a>
							{/if}
						</li>
					{/each}
				</ul>
			</div>
		</nav>

		<main id="icerik" tabindex="-1" class="flex-1 outline-none">
			{@render children()}
		</main>

		<footer
			class="flex flex-col gap-1 border-t-[1.5px] border-base-content px-5 py-4 text-sm text-base-content/70 sm:flex-row sm:justify-between sm:px-8"
		>
			<p>{m.footer_source()}</p>
			<p class="shrink-0">{m.footer_project()}</p>
		</footer>
	</div>

	<div class="drawer-side z-10">
		<label for="page-drawer" aria-label={m.nav_close()} class="drawer-overlay"></label>
		<aside class="flex min-h-full w-72 flex-col border-r-[1.5px] border-base-content bg-base-100">
			<div class="flex items-center justify-between border-b-[1.5px] border-base-content p-2 pl-4">
				<span class="font-display text-lg font-semibold">{m.nav_label()}</span>
				<label for="page-drawer" aria-label={m.nav_close()} class="btn btn-square btn-ghost btn-sm">
					<X class="size-5" aria-hidden="true" />
				</label>
			</div>
			<ul class="menu w-full text-base">
				<li>
					<a
						href={href('/')}
						class={current === '/' ? 'menu-active' : ''}
						onclick={() => (drawerOpen = false)}
					>
						<House class="size-5" aria-hidden="true" />
						{m.nav_home()}
					</a>
				</li>
				{#each pages as p (p.id)}
					<li>
						<a
							href={href(p.id)}
							class={current === p.id ? 'menu-active' : ''}
							aria-current={current === p.id ? 'page' : undefined}
							onclick={() => (drawerOpen = false)}
						>
							<span class="w-10 font-display text-xl font-bold tabular-nums" aria-hidden="true">
								{p.figure}
							</span>
							{p.label()}
						</a>
					</li>
				{/each}
			</ul>
		</aside>
	</div>
</div>
