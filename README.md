# Tonnetz-53

TÜBİTAK 2204-A (Matematik) projesi. Türk müziğinin 24 perdelik Arel-Ezgi-Uzdilek (AEU) sistemini 53 eşit bölünmeli Tonnetz torusu üzerinde inceler: sistem kaç akoru tümüyle içerir, P, L, R çevrimleri hangi uzunluktadır, makam dizileri ağ üzerinde hangi şekilleri verir?

Site: [tonnetz.isrky.com](https://tonnetz.isrky.com) (Türkçe ve İngilizce).

## Depo

| Klasör   | İçerik                                                                                          |
| -------- | ----------------------------------------------------------------------------------------------- |
| `math/`  | Python çekirdeği (`src/tonnetz`), pytest testleri, Jupyter defterleri, veri dışa aktarımı.      |
| `data/`  | Çekirdeğin ürettiği JSON dosyaları. Sitedeki ve rapordaki sayıların tek kaynağıdır.             |
| `web/`   | SvelteKit sitesi: etkileşimli kafes, torus, çevrimler, makamlar, kod görüntüleyici, sunum kipi. |
| `rapor/` | Rapor için şekiller ve tablolar (defterlerden üretilir).                                        |
| `docs/`  | Proje belgesi (`PROJE-BRIFI.md`): tanımlar, doğrulanmış sayılar, varsayımlar, açık sorular.     |

## Gerekenler

Python 3.11 ya da üstü ve [uv](https://docs.astral.sh/uv/), site için [Bun](https://bun.sh/).

## Komutlar

Matematik çekirdeği (`math/` içinde):

```sh
uv run pytest                 # proje belgesindeki doğrulanmış sayıların testleri
uv run python export.py       # data/*.json dosyalarını yeniden üretir
uv run python export_code.py  # sitedeki kod görüntüleyicinin verisini üretir
```

Web sitesi (`web/` içinde):

```sh
bun install
bun run dev                                  # geliştirme sunucusu
bun run check                                # tür denetimi
bun run lint                                 # biçim ve ESLint denetimi
bun run test:unit -- --run --project server  # TypeScript çekirdeğini data/ ile karşılaştırır
bun run test:e2e                             # uçtan uca testler (Playwright)
bun run build                                # herkese açık site: web/build/
bun run build:offline                        # tek dosyalık çevrim dışı sürüm
```

Çalışma kuralları ve komutların sırası `CLAUDE.md` dosyasında, sitenin ayrıntıları `web/README.md` dosyasındadır.

## Durum

İspatlar ve rapor metni öğrencilere aittir. Depodaki kod hesap, doğrulama ve görselleştirme içindir. Proje belgesinde varsayım olarak işaretli kabuller (AEU perdelerinin beşli zinciri olması, makam dizilerinin koma adımları) sitede de “Varsayım” rozetiyle gösterilir.

## Lisans

- Kod (`math/`, `web/` ve betikler): MIT lisansı, [LICENSE](LICENSE).
- İçerik (belgeler, site metinleri, şekiller, görseller ve `data/` altındaki veriler): Creative Commons Atıf 4.0 Uluslararası (CC BY 4.0), [LICENSE-CC-BY-4.0](LICENSE-CC-BY-4.0).

İçeriği kullanırken “Tonnetz-53 proje ekibi” adını ve sitenin adresini (`https://tonnetz.isrky.com`) belirtmeniz yeterlidir.
