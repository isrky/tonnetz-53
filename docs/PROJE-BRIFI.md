# 53 Komalık Tonnetz: Proje Brifi

Bu belge, projenin bütün bağlamını Claude Code'a aktarmak için yazıldı. Depoda `docs/PROJE-BRIFI.md` olarak durmalı. Kısa ve kalıcı çalışma kuralları `CLAUDE.md` dosyasındadır.

Durum etiketleri:
- **[DOĞRULANDI]**: Kısa bir Python betiğiyle sayısal olarak denetlendi. İspatı henüz yazılmadı.
- **[VARSAYIM]**: Kaynaktan doğrulanması gereken kabul.
- **[AÇIK]**: Henüz yanıtlanmamış soru.

---

## 1. Proje özeti

- **Yarışma:** TÜBİTAK 2204-A Lise Öğrencileri Araştırma Projeleri Yarışması (58. yarışma, 2027), ana alan Matematik.
- **Çalışma başlığı:** "53 Komalık Tonnetz: Türk Müziği Perde Sisteminin Torus Üzerinde Cebirsel ve Kombinatorik İncelenmesi" (12 kelime, sınır 15).
- **Ana soru:** 24 perdelik Arel-Ezgi-Uzdilek (AEU) sistemi, 53 eşit bölünmeli (53-TET) Tonnetz torusunun neresinde durur? Kaç akoru tümüyle içerir, makam dizileri ağ üzerinde hangi şekilleri oluşturur?
- **Genelleme sorusu:** N-TET Tonnetz'lerinde P, L, R dönüşümlerinin ikili çevrimleri hangi uzunluktadır? 12-TET'teki hekzatonik ve oktatonik sistemler neden 53-TET'te ortadan kalkar?
- **Çıktılar:**
  1. Matematik çekirdeği: Python paketi ve Jupyter defterleri (hesap, doğrulama, şekil üretimi).
  2. Görsel ve sunum katmanı: SvelteKit web sitesi (etkileşimli Tonnetz, torus, çevrim animasyonları, sunum modu).
  3. Proje raporu için malzeme: tanımlar, teorem ifadeleri, tablolar, şekiller.

## 2. Yarışma kısıtları

- Son başvuru: **4 Ocak 2027**. Bu brif 5 Aralık 2026'da yazıldı, yani yaklaşık dört hafta var.
- Rapor en fazla 20 sayfa. Proje adı en fazla 15 kelime. Özet 150-250 kelime. Sözlü sunum en fazla 10 dakika. Poster de isteniyor.
- Her proje bir tematik alan da seçmek zorunda. **Öneri: STEAM.** Yedek seçenek: Görsel ve İşitsel Sanatlar. Raporun giriş bölümünde tematik alanla bağ bir iki cümleyle açıkça kurulmalı. **[AÇIK]** Son karar verilmedi. Tematik alanın puanlamaya etkisi rehberden doğrulanmadı.
- Rehbere göre en önemli ölçüt, fikrin ve çalışmanın öğrencilere ait olmasıdır. Bu yüzden:
  - Teoremlerin ispatını ve rapor metnini öğrenciler yazar. Claude Code hesap altyapısını, doğrulama testlerini ve görselleştirmeyi kurar.
  - İspat taslağı istenirse "taslak" olarak işaretlenir ve öğrencinin kendi cümleleriyle yeniden kurması beklenir.
- **[AÇIK]** Rehberin matematik projelerine özel bölümü (3.6.6) ve yapay zekâ kullanım kuralları henüz okunmadı. Başvurudan önce okunmalı.
- **[AÇIK]** Projeyi yürütecek öğrencilerin sınıf düzeyi ve müzik altyapısı bilinmiyor. Anlatım düzeyi buna göre ayarlanacak.

## 3. Matematiksel kurulum

### 3.1 Perde sınıfları ve aralıklar

- Perde sınıfları Z_N ile gösterilir. Ana durum N = 53. Bir adım bir Holder komasıdır (yaklaşık 22,64 sent).
- 53-TET'te aralıklar (koma cinsinden):

| Aralık | Koma | AEU adı / simgesi |
|---|---|---|
| Koma | 1 | F |
| Bakiye | 4 | B |
| Küçük mücenneb | 5 | S |
| Büyük mücenneb | 8 | K |
| Tanini | 9 | T |
| Küçük üçlü | 14 | |
| Büyük üçlü | 17 | |
| Tam dörtlü | 22 | |
| Tam beşli | 31 | |
| Oktav | 53 | |

- 53-TET'in seçilme nedeni: beşlisi saf beşliye yaklaşık 0,07 sent, büyük üçlüsü saf büyük üçlüye yaklaşık 1,4 sent uzaklıktadır. Türk müziği kuramındaki 53 koma anlatımıyla örtüşür.

### 3.2 Tonnetz

- Düğümler: Z_53'ün 53 elemanı.
- Kenarlar: aralarındaki fark ±14, ±17 veya ±31 olan düğümler. Toplam 3·53 = 159 kenar.
- Üçgenler (akorlar):
  - Majör: M(x) = {x, x+17, x+31}
  - Minör: m(x) = {x, x+14, x+31}
  - Toplam 53 + 53 = 106 üçgen.
- Euler karakteristiği: 53 − 159 + 106 = 0. Torusla uyumlu. **[DOĞRULANDI]** (sayım), torus olduğunun ispatı rapora yazılacak. Euler karakteristiğinin 0 olması torusu Klein şişesinden ayırmaz. İspatın doğal çıkış noktası `lattice.py` içindeki çekirdek tabanıdır (determinantı N).
- **[DOĞRULANDI]** Her düğümün çevresindeki altı üçgen tek bir halka oluşturur (tablodaki beş bölünme için, `test_vertex_link_is_a_single_cycle`).

### 3.3 P, L, R dönüşümleri

Her biri bir üçgeni bir kenarı üzerinden komşu üçgene çevirir ve involüsyondur.

| Dönüşüm | Eşleme | Hareket eden sesin adımı |
|---|---|---|
| P | M(x) ↔ m(x) | 3 koma |
| L | M(x) ↔ m(x+17) | 5 koma (küçük mücenneb) |
| R | M(x) ↔ m(x−14) = m(x+39) | 8 koma (büyük mücenneb) |

- Her N için R adımı = P adımı + L adımı. **[DOĞRULANDI]**
- Bileşimler majör akorlar üzerinde ötelemedir (önce soldaki uygulanır):
  - PL: M(x) → M(x−17)
  - PR: M(x) → M(x+14)
  - LR: M(x) → M(x+31)
- Bileşim sırası için kod ve raporda tek bir kural seçilip her yerde aynı kullanılmalı.

### 3.4 Beşli zinciri koordinatı

- 31, Z_53'ün üretecidir. Her perde 31·k (mod 53) biçiminde yazılır. k, "beşli zincirindeki konum"dur.
- Bu koordinatta: beşli = +1, büyük üçlü = −8 (çünkü 31·(−8) ≡ 17), küçük üçlü = +9 (çünkü 31·9 ≡ 14).
- Akorlar: M(k) = {k, k−8, k+1}, m(k) = {k, k+9, k+1}.

## 4. Sonuçlar ve teorem adayları

### 4.1 AEU sistemi içindeki akorlar

- **[VARSAYIM] V1:** AEU'nun 24 perdesi, 24 ardışık saf beşlilik bir zincirdir. 53-TET'te bu, {31k mod 53 : k = k₀, …, k₀+23} kümesidir. Kaba çargâh 0 numaralı perde alınınca k₀ = −12'dir (çargâhtan 11 beşli yukarı, 12 beşli aşağı). İkincil kaynaklarla uyumludur (aşağıdaki kaynak notu). Bir nazariyat kitabından doğrulanınca etiket kaldırılacak.
- **[DOĞRULANDI]** (V1 altında) k₀ = −12 zinciri, `math/src/tonnetz/aeu.py` içindeki 24 satırlık perde tablosuyla aynı kümeyi verir: 0, 4, 5, 8, 9, 13, 14, 17, 18, 22, 23, 26, 27, 30, 31, 35, 36, 39, 40, 44, 45, 48, 49, 52. Bu tabloda çargâh 0, rast 31, dügâh 40 numaradır. Tablo `data/aeu.json` dosyasına perde adları ve kaynaklarıyla yazılır.
- **[DOĞRULANDI]** V1 altında 106 akorun tam 30'u (15 majör, 15 minör) tümüyle AEU perdelerinden oluşur. Sonuç k₀ seçiminden bağımsızdır.
- **Teorem adayı T1:** n ardışık beşlilik bir zincir (9 ≤ n ≤ 45), Z_53 Tonnetz'inde tam 2·(n − 9) üçgen içerir. n = 24 için 30.
  - **[DOĞRULANDI]** Formül tam olarak 9 ≤ n ≤ 45 aralığında tutar (`math/tests/test_brief.py`, bütün n ve k₀ değerleri için kaba kuvvet). n < 9 için sayı 0'dır. n ≥ 46 için zincir beşliler çemberinde sarmalar ve gerçek sayı formülden büyüktür.
  - **[DOĞRULANDI]** V1 altında 24 perde ve 30 akor ağ üzerinde tek bağlantılı bölge oluşturur (bütün k₀ değerleri için).
  - **[DOĞRULANDI]** Aynı formül 12 bölünmede de tutar: açıklık 4'tür ve 4 ≤ n ≤ 9 için akor sayısı 2·(n − 4) çıkar. n = 7 (majör dizi) için 6, yani 3 majör ve 3 minör akor.
  - V1 için kaynak notu (6 Aralık 2026, güncellendi): K. Yılmaz, “Arel-Ezgi-Uzdilek ses sistemi üzerine”, Rast Müzikoloji Dergisi 8(1), 2020, s. 2348-2365 (dergipark.org.tr/tr/download/article-file/1355125). Makalenin metni, 24 perdenin çargâh perdesinden tize doğru 11 tam beşli ve 12 tam dörtlü alınarak elde edildiğini yazıyor. Makaledeki perde tablosu görsel olduğu için okunamadı. Perde adları ve koma değerleri Wikipedia “Turkish makam” maddesindeki tablodan alındı ve zincirle birebir örtüşüyor. İki kaynak da ikincildir. Hangi nazariyat kitabının esas alınacağına proje sahibi karar verecek (bölüm 10). Bu yüzden V1 etiketi duruyor.
- **[AÇIK]** Bu 30 üçgenin oluşturduğu bölgenin şekli (şerit mi, bağlantılı mı, sınırı nasıl) çizilip betimlenecek.

### 4.2 Çevrim teoremi

- **Teorem adayı T2:** N-TET'te küçük üçlü a, büyük üçlü b, beşli a+b adım olsun. PL çevriminin uzunluğu 2N/ebob(N, b), PR çevriminin 2N/ebob(N, a), LR çevriminin 2N/ebob(N, a+b) akordur.
- **Sonuç:** N asalsa üç çevrim de 2N akorun tümünü dolaşır, yani dual grafta Hamilton çevrimidir.
- **[DOĞRULANDI]** Formül, 5 ≤ N ≤ 40 aralığında kurulabilen 14.604 (N, a, b) üçlüsünün hepsinde tutar (`test_cycle_length_formula_for_every_triple`). Bir çevrimin bütün akorları dolaşması için tam koşul ebob(N, d) = 1 olmasıdır (d öteleme adımı). N'nin asal olması yeterli koşuldur.
- **[DOĞRULANDI]** tablo:

| N | (a, b, a+b) | P, L, R adımı | PL | PR | LR |
|---|---|---|---|---|---|
| 12 | (3, 4, 7) | 1, 1, 2 | 6 | 8 | 24 |
| 19 | (5, 6, 11) | 1, 2, 3 | 38 | 38 | 38 |
| 31 | (8, 10, 18) | 2, 3, 5 | 62 | 62 | 62 |
| 41 | (11, 13, 24) | 2, 4, 6 | 82 | 82 | 82 |
| 53 | (14, 17, 31) | 3, 5, 8 | 106 | 106 | 106 |

- Sayılar teorisi bağlantısı: 12, 41 ve 53, log₂(3/2)'nin sürekli kesir yaklaşımlarının paydalarıdır (7/12, 24/41, 31/53).

### 4.3 Tonnetz grafının çapı (ikincil)

- Soru: Bir perdeden diğerine en çok kaç beşli/üçlü adımıyla gidilir?
- **[DOĞRULANDI]** Çap: N=12 için 2, 19 için 3, 31 için 4, 41 için 4, 53 için 5.
- Olası genişleme: altıgen kafes sayımıyla N ≤ 3d² + 3d + 1 eşitsizliği. Zaman kalırsa.

### 4.4 Makam dizileri

Diziler koma adımlarıyla. **[VARSAYIM] V2:** Hepsi bir Türk müziği nazariyat kaynağından doğrulanacak.

| Makam | Adımlar | Koma |
|---|---|---|
| Çargâh | T T B T T T B | 9 9 4 9 9 9 4 |
| Bûselik | T B T T B T T | 9 4 9 9 4 9 9 |
| Kürdî | B T T T B T T | 4 9 9 9 4 9 9 |
| Rast | T K S T T K S | 9 8 5 9 9 8 5 |
| Uşşak | K S T T B T T | 8 5 9 9 4 9 9 |
| Hicaz | S A S T K S T | 5 12 5 9 8 5 9 |

- **Düzeltme (6 Aralık 2026):** Bu tabloda Hicaz için önce S A S T B T T yazılmıştı. Bu adımlar Hümâyun dizisidir. TDV İslâm Ansiklopedisi, Hicaz dizisini yerinde hicaz dörtlüsüne nevâda rast beşlisinin, Hümâyun dizisini aynı dörtlüye nevâda bûselik beşlisinin eklenmesiyle tanımlar (islamansiklopedisi.org.tr/hicaz--musiki ve /humayun-2). Rast beşlisi T K S T olduğundan Hicaz S A S T K S T olur. Hicaz dörtlüsü 5 + 12 + 5 = 22 koma olduğu için artık ikilinin 12 koma alınması yerindedir. **[AÇIK]** Hümâyun'un yedinci dizi olarak eklenip eklenmeyeceğine proje sahibi karar verecek. Eklenirse şekil sınıfı sayısı 5 olur.
- **Karar perdeleri:** Çargâh dizisi çargâh (0), Rast dizisi rast (31), öbür diziler dügâh (40) perdesinden başlatılır. Perde numaraları 4.1'deki tablodan gelir. Hicaz ve Hümâyun için durak (dügâh) TDV maddelerinde, Rast, Uşşak ve Çargâh için Wikipedia “Turkish makam” maddesinde yazıyor. Bûselik ve Kürdî'nin dügâhta karar verdiği okunan kaynaklarda açıkça yazmıyor ve V2 kapsamında doğrulanacak.
- Her dizi için: Tonnetz üzerindeki düğüm kümesi, içerdiği üçgenler, bağlantılılık, beşli zinciri koordinatındaki görünüm.
- **[DOĞRULANDI]** (V2 altında, `data/makams.json`) Çargâh, Bûselik ve Kürdî dizileri hiçbir Tonnetz üçgeni içermez. Bu dizilerin perdeleri yalnız beşlilerle bağlıdır (zincirde 7 ardışık konum), üçlüleri 18 ya da 13 komadır. Rast 2 majör ve 1 minör, Uşşak 1 majör, Hicaz 2 majör ve 2 minör akor içerir. Hicaz zincirde 17 konumluk bir yaya sığar.
- **[DOĞRULANDI]** (V1 ve V2 altında) Altı dizi kendi karar perdesinden başlatılınca bütün perdeleri AEU kümesinin içinde kalır. Bu yerleşimde Çargâh ve Bûselik dizileri aynı yedi perdeden oluşur. Akor sayıları ve şekil sınıfları ötelemeden etkilenmez.
- **[DOĞRULANDI]** (V2 altında) Öteleme ve yansıma altında şekil sınıfları: {Çargâh, Bûselik, Kürdî}, {Rast}, {Uşşak}, {Hicaz}.
- V2 için kaynak notu (6 Aralık 2026): Aralık simgeleri ve koma değerleri (F 1, B 4, S 5, K 8, T 9, A 12-13) Wikipedia "Turkish makam" maddesindeki tabloyla uyuşuyor. Çargâh dizisi aynı maddedeki perde tablosundan hesaplanınca T T B T T T B çıkıyor. Diğer beş dizinin adımları okunan kaynaklarda açıkça yazmıyor. Bûselik ve Rast için kaynaklarda başka biçimler de geçiyor. V2 hâlâ varsayımdır ve bir nazariyat kitabından doğrulanmalıdır.

## 5. Ön çalışmalar ve özgünlük sınırı

Raporda bunlara açıkça atıf yapılmalı. Özgünlük iddiası bu çalışmalardan farkın net yazılmasına bağlıdır.

- **M. J. Catanzaro, "Generalized Tonnetze", Journal of Mathematics and Music 5(2), 2011** (arXiv:1612.03519). Tonnetz'i her N için N-TET'e ve keyfi üçlülere genelleyip çıkan uzayları sınıflandırır. T2'nin grup kuramsal arka planı burada ve ilgili literatürde genel hâliyle bilinir.
- **L. Nuño, "Tonnetze and Tori for the 19-, 31-, and 53-Tone Equal Temperaments", MCM 2024** (DOI 10.1007/978-3-031-60638-0_20). 53-TET Tonnetz'i tek başına yeni değildir.
- **İTÜ, SMC 2024: "Introducing MakamNetz" ve "Exploring Perde-Space: 3-D Tonnetz Visualization for Makam Music".** Makam müziği için Tonnetz uyarlamaları. İkincisi teorem ispatlamaz, uzman puanlarıyla korelasyona dayanır.
- **Crans, Fiore, Satyendra, "Musical Actions of Dihedral Groups", American Mathematical Monthly, 2009** (arXiv:0711.1873). 12-TET'te PLR grubunun yapısı.
- **Albini ve Antonini, "Hamiltonian Cycles in the Topological Dual of the Tonnetz", MCM 2009.** 12-TET dual grafındaki Hamilton çevrimleri.
- **M. E. Ocak, Bilim ve Teknik, Haziran 2022.** T/I ve PLR gruplarını anlatan Türkçe yazı.

**Bu projenin katkısı:** AEU alt kümesi üzerinde ispatlı sayma sonuçları (T1), çevrim teoreminin lise düzeyinde açık ispatı ve makam aralıklarıyla yorumu (T2), makam dizilerinin ağ üzerindeki şekillerinin sınıflandırılması.

## 6. Depo yapısı

```
tonnetz-53/
├── CLAUDE.md
├── docs/
│   └── PROJE-BRIFI.md
├── math/
│   ├── pyproject.toml
│   ├── src/tonnetz/        # çekirdek kitaplık
│   ├── tests/              # pytest, bu brifteki her [DOĞRULANDI] sayı bir test
│   ├── notebooks/          # anlatımlı Jupyter defterleri
│   └── export.py           # web için JSON üretir
├── data/                   # export.py çıktıları (tek doğruluk kaynağı)
├── web/                    # SvelteKit sitesi
└── rapor/                  # şekiller, tablolar, öğrencilerin rapor taslağı
```

## 7. Matematik çekirdeği (Python + Jupyter)

- Python 3.11+, `uv` ile yönetilir. Çekirdek kitaplığın bağımlılığı yoktur. Testler `pytest` ve `networkx`, defterler `numpy`, `matplotlib`, `jupyter` kullanır.
- `tonnetz` paketi her şeyi N ve (a, b) parametreleriyle genel yazar. 53 özel durum değil, bir parametredir.
- Beklenen işlevler:
  - `Tonnetz(N, a, b)`: düğümler, kenarlar, üçgenler, Euler karakteristiği.
  - `P`, `L`, `R` ve bileşimleri, çevrim uzunlukları.
  - `chain(n, k0)`: beşli zinciri, içerdiği üçgenlerin sayımı.
  - `diameter()`, `distances_from(x)`.
  - `scale(tonic, steps)`: makam dizisi, içerdiği üçgenler, bağlantılı bileşenler.
- Testler: 4. bölümdeki bütün sayılar. T1 formülü n = 9…52 için kaba kuvvetle karşılaştırılır ve formülün geçerli olduğu aralık raporlanır.
- Defterler: (1) kurulum ve torus, (2) AEU ve T1, (3) çevrimler ve T2, (4) çap, (5) makamlar.
- `export.py`, web sitesinin kullanacağı JSON dosyalarını `data/` altına yazar. Sitedeki hiçbir sayı elle girilmez.

## 8. Web sitesi (SvelteKit)

### 8.1 Amaç

Jüri sunumunda ve stantta kullanılacak görsel katman. İki kullanım: (a) öğrencinin 10 dakikalık sunumu yönettiği tam ekran sunum modu, (b) jürinin stantta kendi başına kurcalayabileceği etkileşimli sayfalar.

### 8.2 Teknik kararlar

- SvelteKit, Svelte 5 (runes), TypeScript, Bun.
- `adapter-static`. Sunum salonunda internet olmayabilir. Site tümüyle çevrim dışı çalışmalı: CDN yok, dış font yok, bütün varlıklar yerel.
- Arka uç yok, veritabanı yok, kimlik doğrulama yok.
- Site `tonnetz.isrky.com` adresinde yayındadır (Cloudflare, alt alan adı). Adres ve dizine eklenme ayarı `web/site.json` dosyasındadır. Worker, Cloudflare Workers Builds ile depoya bağlıdır: `main` dalına her gönderim kendiliğinden yayınlanır (6 Aralık 2026). Aynı kaynaktan iki yapı çıkar (karar: 5 Aralık 2026):
  - `bun run build` → `web/build/`: herkese açık site. Sayfalar ön işlenir, her sayfanın kendi başlığı ve açıklaması olur.
  - `bun run build:offline` → `web/build-offline/index.html`: sunum bilgisayarında çift tıklamayla açılan tek dosya. Hash yönlendirme kullanır, bütün varlıklar dosyaya gömülüdür, sunucu gerekmez.
- Herkese açık sitede öğrencilerin adı, okulu ve fotoğrafı izin alınmadan yer almaz.
- Rapor metni siteye birebir kopyalanmaz. Site kendi kısa anlatımını kullanır. Rapor intihal yazılımıyla tarandığı için, değerlendirme bitmeden önce rapor metninin açık internette bulunması benzerlik sonucunu etkileyebilir. **[AÇIK]** Yayım zamanı için rehberdeki kurallara bakılacak. Proje sahibinin kararı (6 Aralık 2026): site arama motorlarına açıktır. `web/site.json` içinde `indexable: true` durur, sayfalar `noindex` etiketi taşımaz, site haritası yapıyla birlikte üretilir ve `robots.txt` onu gösterir. Değer `false` yapılırsa bunların hepsi tek satırla geri alınır.
- Kod sayfaları Python kaynağını ve defter açıklamalarını yayımlar. Öğrencilerin rapor metni bu açıklamalardan cümle almamalıdır.
- Açık sitede arama motoru ve paylaşım için başlık, açıklama, kanonik adres, dil bağlantıları (hreflang) ve önizleme görseli (`web/static/og.png`, `bun run og` ile üretilir) bulunur. Yine de dış kaynak yüklenmez.
- Bulunamayan adresler iki dilde ana sayfaya bağlanan bir hata sayfası gösterir (`404.html`).
- Canlı sitede Cloudflare Web Analytics açıktır ve proje sahibinin kararıyla (6 Aralık 2026) açık kalır: sayfalar `static.cloudflareinsights.com` adresinden `beacon.min.js` yüklüyor ve `/cdn-cgi/rum` adresine istek gönderiyor. Bu istekler depoda yoktur, Cloudflare yayın sırasında ekler. Yukarıdaki dış kaynak kuralının bilinen tek istisnasıdır ve çevrim dışı yapıyı etkilemez. `web/site.json` içinde `analytics: "cloudflare"` olarak kayıtlıdır. `bun run check:external` bu istekleri ayrı sayar, başka her dış isteği hata sayar.
- Düzlem kafes için SVG. Torus için Three.js (Threlte). Ses için Web Audio API.
- `src/lib/tonnetz/`: Python çekirdeğinin TypeScript karşılığı. Vitest testleri `data/` altındaki JSON ile karşılaştırma yapar, böylece iki uygulama birbirini denetler.
- Arayüz Türkçe ve İngilizce (karar: 5 Aralık 2026). Temel dil Türkçedir. Herkese açık sitede İngilizce `/en/` altındadır. Türkçe metinler TDK yazım ve noktalama kurallarına uyar.
- Arayüz bileşenleri daisyUI 5 ile kurulur. Görsel yön: Bauhaus (görünür ızgara, düz renk, geometrik yazı).
- Projeksiyonda okunurluk: büyük punto, yüksek karşıtlık, açık ve koyu tema, 1920×1080 ve 1280×720'de sınanmış yerleşim. Uçtan uca testler ayrıca 390×844 (telefon) görünümünde çalışır.
- Renk tek başına anlam taşımaz. Majör ve minör üçgenler renk yanında yön ve desenle de ayrılır.

### 8.3 Sayfalar

| Yol | İçerik |
|---|---|
| `/` | Projenin tek cümlelik sorusu ve sayfalara giriş. |
| `/tonnetz` | Etkileşimli düzlem kafes. N seçici (12, 19, 31, 41, 53). Üçgene tıklayınca akor çalar ve P, L, R komşuları vurgulanır. |
| `/torus` | Kafesin torusa sarılma animasyonu. 12 ve 53 yan yana. |
| `/aeu` | 53 düğüm içinde 24 AEU perdesi ve 30 akor. Zincir uzunluğu n için kaydırıcı, 2·(n−9) sayacı canlı güncellenir. |
| `/cevrimler` | PL, PR, LR çevrimlerinin adım adım animasyonu. 12-TET'te kapanan kısa çevrim ile 53-TET'te bütün akorları dolaşan çevrim karşılaştırması. Çevrim uzunluğu tablosu. |
| `/cap` | Seçilen perdeden uzaklık ısı haritası, çap değeri. |
| `/makamlar` | Makam seçici. Dizinin ağ üzerindeki şekli, içerdiği akorlar, dizi ve akorların seslendirilmesi. |
| `/kod` | Kod görüntüleyici. Beş defter (açıklama, kod, kayıtlı çıktı, şekil) ve Python kaynak dosyaları (her işlevin açıklamasıyla). Defterdeki işlev adları tanımlarına bağlanır. Kod sitede çalıştırılmaz. Açıklamalar hesabı anlatır, ispat ve rapor metni içermez. |
| `/sunum` | Tam ekran sunum modu. Ok tuşlarıyla ilerler, yukarıdaki görselleri sabit bir sırayla ve hazır durumlarla açar. |

### 8.4 Ses

- Frekans: f = f₀ · 2^(k/53). Referans perde ayarlanabilir.
- Aynı akorun 12-TET ve 53-TET sürümlerini art arda çalan karşılaştırma düğmesi.
- Ses yalnızca kullanıcı etkileşimiyle başlar (tarayıcı kısıtı). Sessize alma düğmesi her sayfada görünür.

### 8.5 Rapor ve poster için dışa aktarım

- Her görsel SVG ya da PNG olarak indirilebilir. Rapor ve posterdeki şekiller siteden üretilir, böylece sunumla aynı görünür.

## 9. Çalışma sırası

| Hafta | İş |
|---|---|
| 1 (5-12 Aralık) | Depo iskeleti. Python çekirdeği ve testler. V1 ve V2'nin kaynaktan doğrulanması. `data/` dışa aktarımı. |
| 2 (13-19 Aralık) | T1 ve T2 için kaba kuvvet doğrulaması, öğrencilerin ispat çalışması. Web: `/tonnetz`, `/aeu`, `/cevrimler`. |
| 3 (20-26 Aralık) | Makam incelemesi. Web: `/makamlar`, `/torus`, `/cap`, ses. |
| 4 (27 Aralık-3 Ocak) | Rapor şekilleri, `/sunum`, çevrim dışı yapı denetimi, son okuma. Başvuru 4 Ocak'tan önce tamamlanır. |

Önce matematik çekirdeği, sonra site. Site, doğrulanmamış bir sayıyı göstermez.

## 10. Açık sorular listesi

1. AEU 24 perdesinin beşli zinciri olarak tanımı (V1). Başlangıç konumu ve perde tablosu ikincil kaynaklardan yazıldı (bölüm 4.1). Karar (6 Aralık 2026): V1 ve V2 için H. S. Arel'in *Türk Mûsikîsi Nazariyatı Dersleri* kitabı esas alınır ve tam metni danışman öğretmen okur. Okuma yapılana kadar V1 ve V2 **[VARSAYIM]** olarak kalır.
2. Makam dizilerinin koma adımları (V2). Hicaz düzeltildi (bölüm 4.4). Karar (6 Aralık 2026): Hümâyun yedinci dizi olarak eklenmez. Altı diziyle çalışılır, Hümâyun raporda gelecek çalışma olarak anılabilir.
3. ~~T1 formülünün geçerli olduğu kesin n aralığı.~~ Yanıtlandı: 9 ≤ n ≤ 45 (bölüm 4.1).
4. Tematik alan için son karar (öneri: STEAM).
5. Rehberin 3.6.6 bölümü ve yapay zekâ kullanım kuralları.
6. Öğrencilerin sınıf düzeyi, müzik altyapısı ve ekipteki kişi sayısı.
7. ~~Sitenin alan adı.~~ Yanıtlandı: site `tonnetz.isrky.com` adresinde yayında (Cloudflare). Site arama motorlarına açıktır (proje sahibinin kararı, 6 Aralık 2026, bölüm 8.2).
8. ~~Cloudflare Web Analytics kapatılacak mı.~~ Yanıtlandı (6 Aralık 2026): açık kalır (bölüm 8.2).
9. ~~Depoya hangi lisans konacak.~~ Yanıtlandı (6 Aralık 2026): kod MIT, içerik ve görseller CC BY 4.0 (`LICENSE`, `LICENSE-CC-BY-4.0`, kök `README.md`).
10. ~~Brif herkese açık bir belge olarak siteden bağlanacak mı.~~ Yanıtlandı (6 Aralık 2026): depoda kalır, siteden bağlanmaz. Sitede “proje belgesi” adıyla anılır.
11. Sunumun ilk adımındaki cümle. “Bu ağda sayıyor ve ispatlıyoruz.” cümlesi ispatlar yazılana kadar kaldırıldı. Proje sahibinin seçtiği yeni cümle (6 Aralık 2026): “Bu ağda akorları sayıyor, bulduğumuz kuralları teorem adayı olarak sunuyoruz.” Sunumun torus adımı da ispat yazılana kadar “Teorem adayı” rozeti taşır. İspatlar tamamlanınca “Teorem adayı” rozetleri güncellenecek.
