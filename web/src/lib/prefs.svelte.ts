// Tema ve ses tercihleri. Yerel depoda saklanır, bütün sayfalarda ortaktır.
const THEME_KEY = 'tonnetz-theme';
const MUTE_KEY = 'tonnetz-muted';
export const DARK_THEME = 'tonnetz-dark';
export const LIGHT_THEME = 'tonnetz';

function read(key: string): string | null {
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
}

function write(key: string, value: string) {
	try {
		localStorage.setItem(key, value);
	} catch {
		// Yerel depo kapalıysa tercih yalnızca bu oturumda geçerli olur.
	}
}

class Prefs {
	dark = $state(false);
	muted = $state(false);

	/** Tarayıcıda bir kez çağrılır (kök yerleşim). */
	load() {
		this.dark = read(THEME_KEY) === DARK_THEME;
		this.muted = read(MUTE_KEY) === '1';
	}

	setDark(value: boolean) {
		this.dark = value;
		write(THEME_KEY, value ? DARK_THEME : LIGHT_THEME);
		document.documentElement.setAttribute('data-theme', value ? DARK_THEME : LIGHT_THEME);
	}

	setMuted(value: boolean) {
		this.muted = value;
		write(MUTE_KEY, value ? '1' : '0');
	}
}

export const prefs = new Prefs();
