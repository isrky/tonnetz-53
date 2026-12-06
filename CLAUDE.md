# Tonnetz-53

TÜBİTAK 2204-A (Matematik) projesi: Türk müziğinin 24 perdelik AEU sistemini 53 komalık Tonnetz torusu üzerinde inceliyoruz. Bütün bağlam, tanımlar, doğrulanmış sayılar ve site planı `docs/PROJE-BRIFI.md` dosyasında. Bir işe başlamadan önce ilgili bölümünü oku.

Son başvuru: 4 Ocak 2027.

## Depo

- `math/`: Python çekirdeği (`src/tonnetz`), pytest testleri, Jupyter defterleri, `export.py`.
- `data/`: `export.py` çıktısı JSON. Sayılar için tek doğruluk kaynağı.
- `web/`: SvelteKit sitesi (Svelte 5, TypeScript, Bun, `adapter-static`).
- `rapor/`: şekiller, tablolar, öğrencilerin rapor taslağı.

## Kurallar

- **Matematik önce.** Bir sayı ya da iddia, Python testinden geçmeden siteye ya da rapor malzemesine girmez.
- **Genel yaz.** Kod N ve aralık parametreleriyle çalışır. 53 sabit olarak gömülmez.
- **Elle sayı girme.** Site bütün sayıları `data/` altındaki JSON'dan ya da kendi hesabından alır. TypeScript çekirdeğinin testleri bu JSON ile karşılaştırma yapar.
- **Etiketlere uy.** Brifte [VARSAYIM] ya da [AÇIK] olarak işaretli bir şeyi doğrulanmış gibi kullanma. Bir varsayımı kaynaktan doğrularsan ya da çürütürsen brifi güncelle.
- **Brifteki sayıyla uyuşmazlık görürsen** sessizce düzeltme. Hangisinin doğru olduğunu göster ve bildir.
- **İspat ve rapor metni öğrencilere ait.** Hesap altyapısı, doğrulama, görselleştirme ve şekil üretimi senin işin. İspat taslağı istenirse "taslak" diye işaretle. Rapor metnini kendiliğinden yazma.
- **Site çevrim dışı çalışır.** CDN, dış font, dış istek yok. Arka uç yok. Tek istisna, canlı sitede Cloudflare'in eklediği Web Analytics ölçümüdür (proje sahibinin kararı, brif 8.2).
- **Dil.** Arayüz ve belgeler Türkçe. TDK yazım ve noktalama kurallarına uy. İki bağımsız cümleyi noktalı virgülle bağlama, nokta ya da bağlaç kullan. Kod tanımlayıcıları İngilizce olabilir.
- **Kod açıklamaları tek yerde durur.** Defterlerde her kod hücresinden önce bir açıklama hücresi bulunur. İşlevlerin açıklaması docstring'dir. İngilizceleri `math/notebooks/<ad>.en.json` ve `math/source.en.json` dosyalarındadır. Biri eksikse `export_code.py` durur. Açıklamalar hesabı anlatır, ispat içermez.
- **Bileşim sırası.** PL, "önce P, sonra L" demektir. Kodda ve metinde aynı kural.

## Komutlar

Matematik çekirdeği (`math/` içinde):

- `uv run pytest`: brifteki bütün doğrulanmış sayıların testi.
- `uv run python export.py`: `data/*.json` dosyalarını yeniden üretir.
- `uv run --group notebooks jupyter nbconvert --to notebook --execute --inplace notebooks/*.ipynb`: defterleri yeniden çalıştırır.
- `uv run python export_code.py`: sitedeki kod görüntüleyicinin verisini üretir (`data/notebooks.json`, `data/source.json`, `data/code-index.json`, `data/notebooks/*.png`).
- `uv sync --group notebooks` ve `uv run jupyter lab`: defterler.

Web sitesi (`web/` içinde, ayrıntı `web/README.md`):

- `bun run dev`: geliştirme sunucusu.
- `bun run check`: tür denetimi. Çeviri dosyalarını önce kendisi derler, temiz klonda da çalışır.
- `bun run test:unit -- --run --project server`: TypeScript çekirdeğini `data/` ile karşılaştırır.
- `bun run test:e2e`: iki yapıyı üretir ve her sayfayı iki dilde açar (Playwright). Herkese açık yapı 1280×720, 1920×1080 ve 390×844 görünümlerinde denenir.
- `bun run lint`: biçim ve ESLint denetimi.
- `bun run build`: herkese açık site (`web/build/`). `robots.txt` dosyasını ve, `web/site.json` içinde `indexable` değeri `true` ise, site haritasını da üretir.
- `bun run build:offline`: çift tıklamayla açılan tek dosya (`web/build-offline/index.html`).

Yayından sonra (`web/` içinde): `bun run check:external`. Canlı sitedeki sayfaların isteklerini listeler ve başka bir alan adına ya da `/cdn-cgi/` adresine gideni hata sayar. Cloudflare Web Analytics istekleri bilinen istisnadır (`web/site.json`, brif 8.2).

Veri değişince sıra: `uv run pytest`, `uv run python export.py`, sonra web testleri.

Kod ya da defter değişince sıra: defterleri yeniden çalıştır, `uv run pytest`, `uv run python export_code.py`, sonra web testleri.
