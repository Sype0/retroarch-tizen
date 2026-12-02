# RetroArch for Tizen

> [!NOTE]
> **Bu proje tamamen yapay zekâ ile yapılmıştır.** Tüm kodu, derleme betikleri ve dokümantasyonu bir
> yapay zekâ asistanı tarafından yazılmıştır; elle yazılmamıştır.

[English](README.md) · **Türkçe**

Samsung Tizen Smart TV'ler için RetroArch. [libretro web player](https://web.libretro.com/)
(RetroArch'ın WebAssembly derlemesi) üzerine TV'ye özel bir katman ekler:

- Kumanda ile gezilen başlatıcı (sistem seç → ROM seç → oyna)
- Kumanda tuşlarının RetroArch tuşlarına çevrilmesi, USB/Bluetooth oyun kolu desteği
- **Telefondan QR ile oyun gönderme** (TizenBrew): TV'deki QR'ı okut, ROM'u seç, oyun TV'de açılır
- ROM'ları **USB bellekten** (yalnızca .wgt) veya **ağ klasöründen** (HTTP) yükleme
- Hafif RGUI menüsü ve TV için ayarlanmış varsayılanlar
- Kayıtlar/ayarlar TV'de kalıcı (IndexedDB)

## Kurulum

### A) TizenBrew modülü (en kolay)

TizenBrew açıkken modül yöneticisine şunu ekle:

```
gh/Sype0/retroarch-tizen
```

### B) .wgt uygulaması (USB desteği için)

TizenBrew Installer ile **GitHub reposundan kur** seçeneğine `Sype0/retroarch-tizen` yaz
veya [Releases](https://github.com/Sype0/retroarch-tizen/releases) sayfasındaki `RetroArch.wgt`
dosyasını USB'den kur. Tizen 7+ TV'lerde installer paketi kendi sertifikanla yeniden imzalar.

Uygulama kabuğu TV'de çalışır; emülatör çekirdekleri (wasm) ilk açılışta
<https://sype0.github.io/retroarch-tizen/> adresinden indirilir, bu yüzden internet gerekir.

## ROM yükleme

**Telefondan (QR, en kolayı):** TizenBrew modülü olarak açınca ana ekranın sağ üstünde bir QR kod çıkar.
Telefonla okut → açılan sayfada ROM'u seç (CD oyunlarında .cue + .bin birlikte) → *Play on TV*.
Sistem dosya uzantısından otomatik seçilir. Oyun oynarken yeni oyun gönderirsen TV ona geçer.
ROM internete çıkmaz, telefon ile TV arasında yerel ağda gider (TV'de çalışan küçük servis:
[`tizenbrew/service.js`](tizenbrew/service.js), port 8085). Telefon ve TV aynı Wi-Fi'da olmalı.
.wgt sürümünde TV sunucu açamadığı için bu özellik yok.

**Ağ klasörü:** ROM'ların olduğu bilgisayarda veya telefonda (Termux dahil):

```sh
python3 tools/rom-server.py /ROM/klasörü
```

Ekrana yazan adresi (ör. `http://192.168.1.20:8000/`) TV'de *Load ROM from network folder* ekranına gir.
Adres hatırlanır.

**USB:** ROM'ları USB belleğe kopyala, TV'ye tak, *Load ROM from USB drive*.

## Kumanda tuşları (oyun içinde)

| Tuş | İşlev |
| --- | --- |
| Yön tuşları | D-Pad |
| OK | A (menüde onay) |
| Geri | B (menüde geri) |
| Kırmızı / 0 | RetroArch menüsü |
| Yeşil / Sarı | Start / Select |
| Mavi / 2 | X / Y |
| 1 / 3 | L / R |
| CH+ / CH− | Durum kaydet / yükle |
| Oynat/Duraklat | Duraklat |

Oyundan çıkmak için menüden **Quit RetroArch** seç.

## Sistemler

NES, SNES, Game Boy / Color / Advance, Sega Master System / Game Gear / Mega Drive / CD / 32X,
PlayStation, PC Engine, Arcade (FBA 2012 CPS-1/2/Neo Geo, MAME 2003-Plus, FinalBurn Neo),
Atari 2600 / Lynx, Neo Geo Pocket, WonderSwan, Virtual Boy, Doom. Liste: [`tools/cores.txt`](tools/cores.txt).

**Nintendo 64 (deneysel):** libretro web için N64 derlemiyor; Mupen64Plus-Next'i bu repoda kaynaktan
derliyoruz ([`extra-cores.yml`](.github/workflows/extra-cores.yml)). WebAssembly'de dynarec olmadığı
için emülatör yorumlayıcı modda çalışır; TV işlemcisinde çoğu 3D oyun (Ocarina of Time dahil) tam
hızın altında kalır. Hızı görmek için RetroArch menüsü → *Settings → On-Screen Display → Notification
→ Display Framerate*.

## Uyumluluk

Libretro'nun web derlemesi Chromium 85+ gerektirir: **Tizen 6.5 ve üzeri (2022 ve sonrası modeller)**.
Daha eski TV'lerde başlatıcı açılır ama çekirdekler hata verir (hata ekranın altında gösterilir).
PlayStation ve büyük arcade oyunları TV'nin işlemcisine göre yavaş olabilir; ROM'lar belleğe
yüklendiği için çok büyük CD imajları (yüzlerce MB) sorun çıkarabilir.

### Örnek oyunlar

Ana ekrandaki **Sample games**, kendi ROM'un olmadan ücretsiz bir homebrew oyunu hemen açar:
Gothicvania (SNES), Thwaite (NES), µCity (GBC), Libbet (GB) ve 240p Test Suite (GBA). Lisansları ve
kaynakları [`tools/samples.txt`](tools/samples.txt) içinde.

### Performans

Her şey TV'nin işlemcisinde WebAssembly olarak çalışır; en çok seçtiğin çekirdek fark yaratır.
TV'de **(fast)** işaretli çekirdekleri seç: SNES için Snes9x 2005, GBA için VBA Next, Mega Drive için
PicoDrive. Tam Snes9x ve mGBA daha doğrudur ama TV işlemcisinde genelde 60 FPS'i tutturamaz.

Uygulama GPU'nun yükünü de küçük tutar: RetroArch her kareyi 1080p ya da 4K yerine 720p'de
(retro oyunların 240p'sinin 3 katı) çizer, görüntüyü TV büyütür. Ses yeniden örnekleme ucuz
"nearest" moduna alınır; menü widget'ları, rewind ve run-ahead her açılışta kapatılır. Başlatıcı
Tizen sürümünün yanında WebGL çizicisini gösterir; "no GPU acceleration" yazıyorsa tarayıcı yazılımla
çiziyordur ve oyunlar yavaş olur, bu durumda çizim 480p'ye düşer. Test için URL parametreleri:
`?res=480|720|1080|native` çizim boyutu, `?fps=1` FPS sayacı, `?debug=1` RetroArch'ın ayrıntılı günlüğü.

## Nasıl çalışır / derleme

`.github/workflows/build.yml`:

1. `tools/cores.txt` içindeki çekirdekleri web.libretro.com'dan indirir, ES modüllerini klasik
   script'e çevirir (wgt içinde `file://` altında da yüklenebilsin diye).
2. RetroArch'ın 133 MB'lık asset paketini gerekli kısımlarına (core info, autoconfig, RGUI, shader) indirger.
3. `extra-cores` ön sürümündeki kaynaktan derlenmiş çekirdekleri (N64) ekler.
4. `app/` + çekirdekler + paketi GitHub Pages'e yayınlar.
5. [tizen.js](https://github.com/reisxd/tizen.js) ile imzalı `RetroArch.wgt` üretir; `v*` etiketinde Release oluşturur.
6. Başsız Chromium ile otomatik testler çalıştırır ([`tools/smoke-test.mjs`](tools/smoke-test.mjs)): çekirdek açma,
   ağ klasöründen ROM yükleme, TizenBrew'daki gibi başka kaynaktan asset yükleme, N64 ve telefondan TV'ye gönderme.

`extra-cores.yml`, libretro buildbot'un web için derlemediği çekirdekleri RetroArch master ile birlikte
Emscripten'le derler ([`tools/extra-cores/build-core.sh`](tools/extra-cores/build-core.sh)): çekirdeğin
libretro-common kopyasındaki RetroArch ile çakışan semboller otomatik yeniden adlandırılır, libco için
Emscripten fiber arka ucu eklenir ([`libco_emscripten_fiber.c`](tools/extra-cores/libco_emscripten_fiber.c),
Asyncify ile bağlanır).

İmzalama için repo secret'ları: `TIZEN_AUTHOR_P12` (base64 PKCS#12) ve `TIZEN_AUTHOR_PASSWORD`; bunlar
yoksa her derleme geçici bir sertifikayla imzalanır.

Yerelde denemek için `app/` klasörünü herhangi bir web sunucusuyla aç; `?base=https://sype0.github.io/retroarch-tizen/`
parametresi çekirdekleri Pages'ten çeker, `?fps=1` RetroArch'ın FPS sayacını açar.

## Lisans

GPLv3. RetroArch ve libretro çekirdekleri kendi lisanslarına tabidir
([RetroArch](https://github.com/libretro/RetroArch), [libretro](https://www.libretro.com/)).
Bu proje libretro ekibiyle bağlantılı değildir. ROM dahil değildir; yalnızca sahip olduğun oyunları kullan.
