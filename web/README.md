# Tonnetz-53 web sitesi

SvelteKit 3 (Svelte 5 runes), TypeScript, Bun, Tailwind 4, daisyUI 5, Paraglide (tr ve en). Proje bağlamı için `../docs/PROJE-BRIFI.md` ve `../CLAUDE.md` dosyalarına bakın.

## Komutlar

| Komut                                                                     | İş                                                                                                                                                        |
| ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bun run dev`                                                             | Geliştirme sunucusu.                                                                                                                                      |
| `bun run check`                                                           | Tür denetimi (svelte-check). Önce çeviri dosyalarını derler (`bun run paraglide`).                                                                        |
| `bun run check:external [adres]`                                          | Yayın sonrası dış istek denetimi. Adres verilmezse `site.json` içindeki adresi açar. Sayfa listesi site haritasından, o yoksa `build/` klasöründen gelir. |
| `bun run og`                                                              | Paylaşım görselini (`static/og.png`) giriş sayfasındaki kafesten üretir. Önizleme sunucusu açık olmalıdır.                                                |
| `bun run test:unit -- --run --project server`                             | TypeScript çekirdeğini `../data/*.json` ile karşılaştırır.                                                                                                |
| `bun run build`                                                           | Herkese açık site: `build/`. Ön işlenmiş sayfalar, Türkçe kökte, İngilizce `/en/` altında.                                                                |
| `bun run build:offline`                                                   | Çift tıklamayla açılan sürüm: `build-offline/index.html`. Hash yönlendirme, her şey tek dosyada.                                                          |
| `bun run test:e2e`                                                        | Playwright: her sayfayı iki dilde ve iki yapıda açar, dış istek ve taşma olmadığını denetler. Önce iki yapıyı üretir.                                     |
| `bun run lint`                                                            | Biçim (Prettier) ve ESLint denetimi.                                                                                                                      |
| `bun run simge`                                                           | Site simgesini `src/lib/assets/favicon.svg` dosyasından yeniden üretir.                                                                                   |
| `node scripts/shot.mjs <klasör> <url> [ad] [genişlik] [yükseklik] [tema]` | Ekran görüntüsü alır, taşma ve dış istekleri bildirir.                                                                                                    |

NixOS'ta Playwright için: `export PW_CHROMIUM=$PLAYWRIGHT_BROWSERS_PATH/chromium-1248/chrome-linux64/chrome`. Başsız kipte torusun (WebGL) çizilmesi için komutlar `env -u WAYLAND_DISPLAY -u DISPLAY` ile çalıştırılır.

Site simgesinin kaynağı `src/lib/assets/favicon.svg` dosyasıdır. Değiştirince `bun run simge` çalıştırın ve yeniden üretilen `static/favicon.ico` ile `static/apple-touch-icon.png` dosyalarını da depoya ekleyin. 16 pikselde net kalması için koordinatları çift sayıda tutun.

`vite preview` en son üretilen yapıyı sunar. Herkese açık siteyi önizlemeden önce `bun run build` çalıştırın.

Yayın: `main` dalına her gönderim Cloudflare Workers Builds ile kendiliğinden yayınlanır (kök klasör `web/`, `bun run build`, `npx wrangler deploy`). Elle yayın gerekirse: `bun run build && bunx wrangler deploy`. Yayından sonra `bun run check:external` çalıştırılır. Ayar `wrangler.jsonc` dosyasındadır ve `build/` klasörünü Cloudflare statik varlığı olarak sunar. Bulunamayan adreslerde `build/404.html` sunulur.

Sitenin adresi ve dizine eklenme ayarı `site.json` dosyasındadır. Site arama motorlarına açıktır (`indexable: true`, brif 8.2): `bun run build` site haritasını üretir ve `robots.txt` onu gösterir. Değer `false` yapılırsa bütün sayfalar `noindex` etiketi taşır, site haritası üretilmez ve `robots.txt` onu göstermez. `analytics` değeri `"cloudflare"` iken `bun run check:external` Cloudflare Web Analytics isteklerini bilinen istisna sayar.

## Kurallar

- **Elle sayı girilmez.** Sayılar `#lib/data.js` (Python çıktısı) ya da `#lib/tonnetz/index.js` (TypeScript çekirdeği) üzerinden gelir. Metin içindeki sayılar ileti parametresidir: `m.home_page_cap({ diameter })`.
- **Dış istek yok.** CDN, dış font, dış görsel yok. JSON `fetch` ile değil `import` ile alınır.
- **Renk tek başına anlam taşımaz.** Majör üçgen yukarı bakar ve düz doludur. Minör üçgen aşağı bakar ve çizgilidir.
- **Varsayımlar etiketlenir.** `aeu.status` ve `makams.status` değeri `varsayım` iken ilgili şeklin yanında `badge badge-warning` ile `m.assumption_badge()` gösterilir.
- **Yazılı CSS seçicisi yok.** Stil, Tailwind ve daisyUI sınıflarıyla işaretlemede verilir. `layout.css` yalnızca içe aktarım, tema ve yazı tipi tanımı içerir. Renkler daisyUI anlamsal adlarıyla kullanılır (`bg-base-200`, `text-primary`, `fill-primary`, `stroke-secondary`). `dark:` kullanılmaz.
- **İçe aktarım yolları** uzantılıdır: `#lib/data.js`, `#lib/nav.js`, `#lib/tonnetz/index.js`, `#lib/audio.svelte.js`, `#lib/prefs.svelte.js`, `#lib/components/Lattice.svelte`, `#lib/paraglide/messages.js`.
- **Site içi bağlantı** her zaman `href('/yol')` ile kurulur (`#lib/nav.js`). İki yapı hedefinde de doğru adresi üretir.
- **Metinler** `messages/{tr,en}/<sayfa>.json` dosyalarındadır. Anahtarlar sayfa adıyla başlar (`aeu_title`). Türkçe metin TDK kurallarına uyar. İki bağımsız cümle noktalı virgülle bağlanmaz.

## Ortak parçalar

| Dosya                                     | İş                                                                                                                                                                                                                                         |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/lib/tonnetz/index.ts`                | `Tonnetz` sınıfı: `tet(N)`, `pitches`, `P/L/R/op/apply`, `cycle`, `chain`, `chordsWithin`, `distancesFrom`, `diameter`, `scale`, `pitchAt`, `kernelBasis`, `frequency`.                                                                    |
| `src/lib/data.ts`                         | `tonnetz`, `cycles`, `chain`, `aeu`, `diameter`, `makams` (JSON).                                                                                                                                                                          |
| `src/lib/components/Lattice.svelte`       | SVG kafes. `chordMark`, `nodeMark` (`off`, `on`, `focus`, `faint`), `nodeHeat`, `nodeLabel`, `nodeName`, `chordLabel`, `domain`, `onchord`, `chordInteractive`, `onnode`, `bind:svg`, `cols`, `rows`. `heatFor(oran)` ısı değerini üretir. |
| `src/lib/components/ExplorerPage.svelte`  | Keşif sayfası iskeleti: solda büyük rakam, başlık ve denetimler, sağda şekil alanı.                                                                                                                                                        |
| `src/lib/components/ExportButtons.svelte` | Şekli SVG ve PNG olarak indirir.                                                                                                                                                                                                           |
| `src/lib/components/Legend.svelte`        | Majör ve minör gösterimi.                                                                                                                                                                                                                  |
| `src/lib/components/Seo.svelte`           | Sayfa başlığı, açıklaması, kanonik adres, dil bağlantıları ve paylaşım etiketleri. Site adını başlığın sonuna kendisi ekler.                                                                                                               |
| `src/routes/+error.svelte`                | Hata sayfası. İki dilde ana sayfaya bağlanır.                                                                                                                                                                                              |
| `src/lib/components/Torus.svelte`         | Kafesin torusa sarılması (Threlte). `t`, `progress` (0 ile 1 arası), `label`, `bind:canvas`, `resetView()`.                                                                                                                                |
| `src/lib/audio.svelte.ts`                 | `player.chord`, `player.chordFromRoot`, `player.pitch`, `player.sequence`, `player.tones`, `player.cancel`, `player.f0`. Yeni ses öncekini keser. Sessize alma `prefs.muted` ile denetlenir.                                               |
| `src/lib/code/`                           | Kod görüntüleyici verisi: `index.ts` (küçük özet, gezinme bunu kullanır), `notebooks.ts`, `source.ts`, `types.ts` (`pick`, `plainTitle`), `reveal.ts`. Büyük dosyalar yalnız kendi sayfalarında yüklenir.                                  |
| `src/lib/components/CodeBlock.svelte`     | Python kodunu belirteçlerden çizer. `lines`, `label`, `start` (satır numarası). Bağlantılı adlar `refHref` ile tanıma gider.                                                                                                               |
| `src/lib/components/NotebookCell.svelte`  | Bir defter hücresi: açıklama ya da kod, kayıtlı çıktı ve şekil.                                                                                                                                                                            |
| `src/lib/prefs.svelte.ts`                 | Tema ve ses tercihi.                                                                                                                                                                                                                       |
| `src/lib/nav.ts`                          | `href`, `pages` (her sayfanın veri kaynaklı ana sayısı).                                                                                                                                                                                   |

## Kod görüntüleyici

`/kod` dizini, `/kod/defter/[slug]` bir defteri, `/kod/kaynak/[slug]` bir Python dosyasını gösterir. Veri `../math/export_code.py` çıktısıdır. Sözdizimi renklendirmesi için kitaplık yoktur: belirteçleri Python'un kendi `tokenize` modülü üretir. Kod sitede çalıştırılmaz, çıktılar defterlerde kayıtlı olanlardır.

Bir tanıma bağlantı `refHref('plr.cycle')` ile kurulur ve `?s=cycle` sorgusunu taşır. Çevrim dışı yapıda sorgu adresin `#` bölümünün içindedir. Kaynak sayfası bunu `afterNavigate` içinde okur.

`ExplorerPage` bileşeninin `notebook` özelliği, keşif sayfasından o sayfanın defterine bağlantı ekler.

## Sunum kipi

`src/routes/sunum/+page.svelte` dokuz adımlık sabit bir sıradır. Sağ ve sol ok, Page Up, Page Down, boşluk, Home ve End tuşlarıyla gezilir. F tam ekranı açar. Adım metinleri `messages/{tr,en}/sunum.json` dosyasındadır ve bütün sayılar veri dosyalarından parametre olarak gelir.

## Tasarım yönü

Bauhaus: görünür ızgara, asimetrik denge, düz renk yüzeyleri, köşeli kutular, geometrik başlık yazısı (Jost) ve okunur gövde yazısı (Inter). Mavi majörü, kırmızı çizgili desen minörü, sarı vurguyu taşır. Her sayfa aynı kafesi başka bir soruyla gösterir. Başlıkta sayfanın hesaplanmış ana sayısı büyük rakam olarak durur.
