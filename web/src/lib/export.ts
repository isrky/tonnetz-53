// Şekilleri SVG ya da PNG olarak indirir (rapor ve poster için, brif 8.5).
// Sınıflar dosya dışında çözülemeyeceği için hesaplanmış stiller öğelere yazılır.

const STYLE_PROPS = [
	'fill',
	'fill-opacity',
	'stroke',
	'stroke-width',
	'stroke-opacity',
	'stroke-dasharray',
	'stroke-linejoin',
	'stroke-linecap',
	'opacity',
	'font-family',
	'font-size',
	'font-weight',
	'text-anchor',
	'dominant-baseline'
];

function serialize(svg: SVGSVGElement): { text: string; width: number; height: number } {
	const clone = svg.cloneNode(true) as SVGSVGElement;
	const originals = [svg, ...svg.querySelectorAll('*')];
	const copies = [clone, ...clone.querySelectorAll('*')];
	originals.forEach((el, i) => {
		const computed = getComputedStyle(el);
		const target = copies[i] as SVGElement;
		for (const prop of STYLE_PROPS) {
			const value = computed.getPropertyValue(prop);
			if (value) target.style.setProperty(prop, value);
		}
		target.removeAttribute('class');
	});
	const box = svg.viewBox.baseVal;
	const width = box.width || svg.clientWidth;
	const height = box.height || svg.clientHeight;
	clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
	clone.setAttribute('width', String(width));
	clone.setAttribute('height', String(height));
	const background = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
	background.setAttribute('x', String(box.x));
	background.setAttribute('y', String(box.y));
	background.setAttribute('width', String(width));
	background.setAttribute('height', String(height));
	background.style.fill = getComputedStyle(document.body).backgroundColor;
	clone.insertBefore(background, clone.firstChild);
	return { text: new XMLSerializer().serializeToString(clone), width, height };
}

function download(blob: Blob, filename: string) {
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = filename;
	a.click();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadSvg(svg: SVGSVGElement, name: string) {
	const { text } = serialize(svg);
	download(new Blob([text], { type: 'image/svg+xml;charset=utf-8' }), `${name}.svg`);
}

export async function downloadPng(svg: SVGSVGElement, name: string, scale = 2) {
	const { text, width, height } = serialize(svg);
	const image = new Image();
	image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
	await image.decode();
	const canvas = document.createElement('canvas');
	canvas.width = Math.round(width * scale);
	canvas.height = Math.round(height * scale);
	canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
	canvas.toBlob((blob) => blob && download(blob, `${name}.png`), 'image/png');
}

/** Three.js gibi canvas tabanlı şekiller için. */
export function downloadCanvasPng(canvas: HTMLCanvasElement, name: string) {
	canvas.toBlob((blob) => blob && download(blob, `${name}.png`), 'image/png');
}
