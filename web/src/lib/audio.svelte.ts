// Web Audio ile seslendirme. f = f0 · 2^(k/N).
// Ses yalnızca kullanıcı etkileşimiyle başlar. prefs.muted her çağrıda denetlenir.
import { prefs } from './prefs.svelte';
import type { Chord, Tonnetz } from './tonnetz';

/** Varsayılan referans: 0 numaralı perde için 220 Hz. Ayarlanabilir. */
export const DEFAULT_F0 = 220;

class Player {
	f0 = $state(DEFAULT_F0);
	private ctx: AudioContext | null = null;
	private live = new Set<OscillatorNode>();

	private context(): AudioContext | null {
		if (typeof window === 'undefined' || prefs.muted) return null;
		this.ctx ??= new AudioContext();
		if (this.ctx.state === 'suspended') void this.ctx.resume();
		return this.ctx;
	}

	/** Çalan ve sıraya alınmış bütün sesleri keser. */
	cancel() {
		for (const osc of this.live) {
			try {
				osc.stop();
			} catch {
				// Zaten durmuş.
			}
		}
		this.live.clear();
	}

	/**
	 * Verilen frekansları aynı anda çalar. start: şimdiden kaç saniye sonra.
	 * start 0 ise önceki sesler kesilir. Böylece yeni seçim eskisinin üstüne binmez.
	 */
	tones(frequencies: number[], duration = 1.2, start = 0) {
		const ctx = this.context();
		if (!ctx) return;
		if (start === 0) this.cancel();
		const t0 = ctx.currentTime + start;
		const peak = 0.22 / Math.max(1, frequencies.length);
		for (const f of frequencies) {
			const osc = ctx.createOscillator();
			const gain = ctx.createGain();
			osc.type = 'triangle';
			osc.frequency.value = f;
			gain.gain.setValueAtTime(0, t0);
			gain.gain.linearRampToValueAtTime(peak, t0 + 0.02);
			gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
			osc.connect(gain).connect(ctx.destination);
			osc.start(t0);
			osc.stop(t0 + duration + 0.05);
			this.live.add(osc);
			osc.onended = () => this.live.delete(osc);
		}
	}

	/** Akorun frekansları: kök, üçlü ve beşli, kökün üstünde sıralı. */
	chordFrequencies(t: Tonnetz, c: Chord): number[] {
		const third = c.kind === 'M' ? t.b : t.a;
		return [0, third, t.fifth].map((d) => t.frequency(c.root + d, this.f0));
	}

	chord(t: Tonnetz, c: Chord, duration = 1.2, start = 0) {
		this.tones(this.chordFrequencies(t, c), duration, start);
	}

	/**
	 * Akoru verilen kök frekansından başlatarak çalar. Aynı akorun iki bölünmedeki
	 * sürümlerini aynı kökten karşılaştırmak için (brif 8.4).
	 */
	chordFromRoot(t: Tonnetz, kind: Chord['kind'], rootHz: number, duration = 1.2, start = 0) {
		const third = kind === 'M' ? t.b : t.a;
		this.tones(
			[0, third, t.fifth].map((d) => rootHz * Math.pow(2, d / t.N)),
			duration,
			start
		);
	}

	/** Tek perde. */
	pitch(t: Tonnetz, p: number, duration = 0.6, start = 0) {
		this.tones([t.frequency(p, this.f0)], duration, start);
	}

	/** Perdeleri art arda çalar (dizi seslendirme). Oktav kapanışı için son öğe N olabilir. */
	sequence(t: Tonnetz, steps: number[], gap = 0.35) {
		steps.forEach((p, i) => this.tones([t.frequency(p, this.f0)], gap * 1.6, i * gap));
	}

	/** Susturma açıldığında çalan sesleri keser. */
	stop() {
		this.cancel();
		void this.ctx?.close();
		this.ctx = null;
	}
}

export const player = new Player();
