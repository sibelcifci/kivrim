# Kıvrım

Altı kısa zihin oyunu. Lumosity'den esinlendi, ama oyunları, adı ve kuralları kendine ait. Hepsi açık; hesap, ücret, reklam ve bildirim yok.

YZM301 Yazılım Test dersi, Ödev 2.

- **Canlı link:** https://sibelcifci.github.io/kivrim/

![Ana sayfa](docs/ana-sayfa.png)

Görüntüdeki kayıtlar örnek veridir.

## Neden bu özellikler?

Ödev reposundaki ([seyyah/challenge1](https://github.com/seyyah/challenge1)) 49.703 Lumosity yorumu tarandı. 1–3 yıldızlı 8.727 yorumda en sık geçen konular ve Kıvrım'ın karşılığı:

| Konu | Yorum | Oran | Kıvrım'da |
|---|---|---|---|
| Ücret, abonelik, kilitli oyunlar | 3.451 | %39,5 | Bütün oyunlar açık, günlük sınır yok |
| Hesap, giriş | 1.032 | %11,8 | Hesap yok; kayıtlar yedeklenip taşınabilir |
| Aynı oyunlar, az çeşit | 617 | %7,1 | Sorular her seferinde yeniden üretilir; günün oyunları değiştirilebilir |
| Bildirim, e-posta, reklam | 459 | %5,3 | Hiçbiri yok |
| Çökme, hata | 442 | %5,1 | Otomatik testler, bozuk kayda dayanıklılık |
| Açıklama eksik | 145 | %1,7 | Puansız alıştırma, her yanlışta açıklama |
| Renk, okunabilirlik | 72 | %0,8 | Hiçbir oyun renk ayırt etmeyi gerektirmez |
| Süre baskısı | 60 | %0,7 | Sakin mod |

Sayım [`scripts/yorum-analizi.py`](scripts/yorum-analizi.py) ile anahtar sözcük eşleştirerek yapıldı. Oranlar yaklaşıktır ve bir yorum birden çok konuya girebilir.

## Oyunlar

| Oyun | Beceri | Nasıl oynanır |
|---|---|---|
| Pazar Filesi | Çalışma belleği | Fileye girip çıkan ürünlerden geriye kalanları bul |
| Makas Değiştir | Kural değiştirme | Sayıya mı şekle mi bakacağın sürekli değişir |
| Ters Tabela | Dikkat | Tabelanın yerine değil yazısına uy; baş aşağıysa tersini yap |
| Kat Planı | Uzamsal düşünme | Planın yalnızca döndürülmüş halini seç |
| Terazi | Mantık | Tartılardan ağırlık sıralamasını çıkar |
| Hece Treni | Türkçe | İpucuna uyan kelimeyi hecelerden kur |

![Terazi](docs/oyun-terazi.png)

## Özgün özellikler

- **Kıvrım çizgisi:** Her oyun ana sayfadaki çizgiye bir kıvrım ekler. Boyu o turdaki doğru oranıdır.
- **Meydan okuma:** Bağlantıyı açan arkadaşın aynı başlangıç düzeyinden, aynı soru havuzuyla oynar. Sunucu gerekmez; soruları bağlantıdaki tohum üretir.
- **Kişiye göre zorluk:** İki doğru üst üste gelince düzey artar, yanlışta azalır.
- **Senin üçlün:** İlgilenmediğin oyunu günlük üçlüden çıkarırsın.
- **Dürüst sonuç:** "Beyin yaşı" gibi iddialar yok. Yalnızca doğru sayısı, düzey ve süre gösterilir.

| Sonuç | Koyu tema | Mobil |
|---|---|---|
| ![Sonuç](docs/sonuc.png) | ![Koyu tema](docs/koyu-tema.png) | ![Mobil](docs/mobil-file.png) |

## Kurulum

Node.js 22 veya üstü gerekir.

```bash
npm install
npm run dev
```

**Teknolojiler:** React, TypeScript, Vite, Vitest, Playwright.

## Testler

| Komut | Ne sınar | Sonuç (23 Aralık 2026) |
|---|---|---|
| `npm test` | Oyun motoru, puanlama, kayıtlar | 23/23 geçti |
| `npm run test:e2e` | Altı oyun baştan sona, süre, klavye, yedek, mobil | 14/14 geçti |

- **Tekrarlanabilirlik:** Sorular tohumlu rastgelelikle üretilir. Aynı tohum aynı soruyu verdiği için testler kararlıdır.
- **Bağımsız doğrulama:** Her oyundan 1.500 soru üretilir. Pazar Filesi, Kat Planı ve Terazi'nin cevapları testte ayrı bir yöntemle yeniden bulunup karşılaştırılır.
- **Yakalanan hata:** Tarayıcı testleri, yeni Chrome sürümünde `scrollTo` değer döndürdüğü için oyuna girerken uygulamanın çöktüğünü buldu. Düzeltildi.

## Sınırlar

- Kayıtlar yalnızca tarayıcıda durur.
- Meydan okuma puanı bağlantının içindedir, elle değiştirilebilir.
- Kıvrım bir oyundur; zekâ ya da sağlık ölçmez.
