// Çevrim dışı yapı: build-offline/ (hash yönlendirme, tek dosyaya gömülü paket).
// Hash yönlendirmede sayfa seçenekleri yasak olduğu için kök +layout.ts dosyası
// yapı süresince kenara alınır ve her durumda geri konur.
import { spawnSync } from 'node:child_process';
import { existsSync, renameSync } from 'node:fs';

const file = 'src/routes/+layout.ts';
const parked = 'src/routes/layout.public.ts.parked';

if (existsSync(parked) && !existsSync(file)) renameSync(parked, file);
renameSync(file, parked);
let status = 1;
try {
	const result = spawnSync('vite', ['build'], {
		stdio: 'inherit',
		env: { ...process.env, TONNETZ_OFFLINE: '1' }
	});
	status = result.status ?? 1;
} finally {
	renameSync(parked, file);
}
process.exit(status);
