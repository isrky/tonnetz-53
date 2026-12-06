/** Kimliği verilen bölümü görünür kılar ve başlığına odaklanır. Hareket azaltma tercihine uyar. */
export function reveal(id: string): void {
	const el = document.getElementById(id);
	if (!el) return;
	const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
	el.querySelector<HTMLElement>('[tabindex="-1"]')?.focus({ preventScroll: true });
}
