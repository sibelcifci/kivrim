"""Lumosity yorumlarında (seyyah/challenge1) şikâyet temalarını sayar.
Kullanım: python scripts/yorum-analizi.py lumosity-feedbacks.md
Yöntem anahtar sözcük eşleşmesidir; oranlar yaklaşıktır, bir yorum birden çok temaya girebilir."""
import re, sys, collections

TEMALAR = {
    "Ücret, abonelik, kilitli oyunlar": r"\b(pay|paid|paying|money|expensive|subscri\w*|premium|price\w*|cost\w*|free (version|games?|trial)|unlock\w*|locked|paywall|refund|charge[ds]?)\b",
    "Aynı oyunlar, az çeşit": r"\b(repetitive|same (\w+ )?games?|variety|boring|more games|new games|limited games)\b",
    "Süre baskısı, hız": r"\b(timer|timed|too fast|time limit|not enough time|rush\w*|slow down|speed)\b",
    "Açıklama eksik, anlaşılmıyor": r"\b(instructions?|tutorial|explain\w*|explanation|confus\w*|don'?t understand|unclear|how to play)\b",
    "Dokunma, gecikme, ekran": r"\b(lag\w*|touch\w*|unresponsive|respond\w*|swip\w*|small screen|too small)\b",
    "Çökme, hata": r"\b(crash\w*|bug|bugs|buggy|freez\w*|froze|glitch\w*|error|won'?t (load|open))\b",
    "Bildirim, e-posta, reklam": r"\b(notifications?|emails?|spam|ads|adverts?|advertis\w*)\b",
    "Hesap, giriş": r"\b(log ?in|login|sign ?(in|up)|account|password|register)\b",
    "İlerleme kaybı, puanlama": r"\b(lost (my|all)|progress|lpi|scores?|scoring|streak)\b",
    "Renk, okunabilirlik": r"\b(colou?r ?-?blind\w*|colou?rs?|contrast|font|dark mode)\b",
}
metin = open(sys.argv[1], encoding="utf-8", errors="replace").read()
yildiz, dusuk = collections.Counter(), []
for blok in re.split(r"\n-{20,}\n", metin):
    m = re.match(r"\s*\[(\d)★\][^\n]*\n(.*)", blok, re.S)
    if not m:
        continue
    yildiz[int(m[1])] += 1
    if int(m[1]) <= 3:
        dusuk.append(re.split(r"\n\s*↳ Lumosity", m[2])[0].lower().replace("’", "'"))
toplam = sum(yildiz.values())
print(f"Toplam {toplam} yorum, 1-3 yıldızlı {len(dusuk)}")
for ad, n in sorted(((ad, sum(bool(re.search(p, y)) for y in dusuk)) for ad, p in TEMALAR.items()), key=lambda x: -x[1]):
    print(f"| {ad} | {n} | %{100 * n / len(dusuk):.1f} |".replace(".", ","))
