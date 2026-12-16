// Site simgesini (favicon) üretir: `bun run simge`
//
// Kaynak: src/lib/assets/favicon.svg. Onu değiştirince bu betiği çalıştır ve
// çıkan dosyaları depoya ekle:
//   static/favicon.ico          32×32 (tarayıcılar /favicon.ico'yu kendiliğinden ister)
//   static/apple-touch-icon.png 180×180, opak kâğıt zemin
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

// Açık temanın kâğıt rengi (src/routes/layout.css, --color-base-100).
const PAPER = '#faf8f2';

const svg = readFileSync('src/lib/assets/favicon.svg');

/** SVG'yi kenarı `size` piksel olan kare PNG'ye çevirir. */
function png(size) {
	// density: 32 birimlik viewBox'ı doğrudan hedef boyutta çizdirir (bulanık büyütme olmaz).
	return sharp(svg, { density: (72 * size) / 32 })
		.resize(size, size)
		.png()
		.toBuffer();
}

/** Tek bir PNG'yi ICO kabına sarar (ICONDIR + ICONDIRENTRY + PNG verisi). */
function ico(data, size) {
	const header = Buffer.alloc(22);
	header.writeUInt16LE(0, 0); // ayrılmış
	header.writeUInt16LE(1, 2); // tür: simge
	header.writeUInt16LE(1, 4); // görsel sayısı
	header.writeUInt8(size, 6); // genişlik
	header.writeUInt8(size, 7); // yükseklik
	header.writeUInt8(0, 8); // palet yok
	header.writeUInt8(0, 9); // ayrılmış
	header.writeUInt16LE(1, 10); // renk düzlemi
	header.writeUInt16LE(32, 12); // piksel başına bit
	header.writeUInt32LE(data.length, 14); // veri boyutu
	header.writeUInt32LE(22, 18); // verinin başlangıcı
	return Buffer.concat([header, data]);
}

writeFileSync('static/favicon.ico', ico(await png(32), 32));

// iOS saydamlığı siyaha boyar ve köşeleri yuvarlar: opak zemin, ortada simge.
const touch = await sharp({
	create: { width: 180, height: 180, channels: 4, background: PAPER }
})
	.composite([{ input: await png(120), gravity: 'centre' }])
	.png()
	.toBuffer();
writeFileSync('static/apple-touch-icon.png', touch);

console.log('simge: static/favicon.ico, static/apple-touch-icon.png');
