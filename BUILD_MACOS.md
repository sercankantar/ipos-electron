# macOS Build Rehberi

Bu rehber, IPOS Data uygulamasını macOS için build almak için gerekli adımları açıklar.

## Gereksinimler

### macOS'ta Build Almak İçin:
- macOS işletim sistemi (Intel veya Apple Silicon)
- Node.js 18+ yüklü olmalı
- Xcode Command Line Tools yüklü olmalı:
  ```bash
  xcode-select --install
  ```

### Windows'tan macOS Build Almak İçin (Cross-platform):
- Bu mümkün değil. macOS build'i sadece macOS üzerinde alınabilir.
- macOS build için bir Mac gereklidir.

## Build Alma Adımları

### 1. Projeyi Hazırlama

```bash
# Bağımlılıkları yükle
npm install

# Next.js build (gerekli)
npm run build
```

### 2. Icon Dosyası Oluşturma (Opsiyonel)

macOS için `.icns` formatında icon dosyası gereklidir. Eğer yoksa:

1. Bir PNG veya SVG icon dosyası hazırlayın (1024x1024 önerilir)
2. İcon dosyasını `.icns` formatına dönüştürün:
   - Online araçlar kullanabilirsiniz: https://cloudconvert.com/png-to-icns
   - Veya macOS'ta `iconutil` komutunu kullanın:
     ```bash
     # .iconset klasörü oluşturun ve farklı boyutlarda icon'ları ekleyin
     # Sonra dönüştürün:
     iconutil -c icns icon.iconset -o public/icon.icns
     ```
3. Icon dosyasını `public/icon.icns` konumuna koyun

**Not:** Icon olmasa bile build alınabilir, ancak varsayılan Electron icon kullanılır.

### 3. Build Alma

#### Test Build (unpacked, hızlı test için):
```bash
npm run electron:pack:mac
```

Bu komut:
- `.next/standalone` klasörünü kullanır
- `dist/mac/` klasöründe unpacked build oluşturur
- `.app` bundle'ı oluşturur ama installer oluşturmaz

#### Production Build (DMG + ZIP):
```bash
npm run electron:build:mac
```

Bu komut:
- `.next/standalone` klasörünü kullanır
- `dist/` klasöründe şunları oluşturur:
  - `IPOS Data-x64.dmg` - Intel Mac'ler için DMG installer
  - `IPOS Data-arm64.dmg` - Apple Silicon Mac'ler için DMG installer
  - `IPOS Data-x64.zip` - Intel Mac'ler için ZIP
  - `IPOS Data-arm64.zip` - Apple Silicon Mac'ler için ZIP

#### Universal Build (Her İki Mimari):
Electron-builder otomatik olarak her iki mimari için build alır.

## Build Sonrası

### Test Etme

1. Unpacked build'i test etmek için:
   ```bash
   open dist/mac/IPOS\ Data.app
   ```

2. DMG'yi test etmek için:
   ```bash
   open dist/IPOS\ Data-arm64.dmg
   # Veya Intel için:
   open dist/IPOS\ Data-x64.dmg
   ```

### Dağıtım

- **DMG dosyası**: Kullanıcılar DMG'yi açıp Applications klasörüne sürükleyebilir
- **ZIP dosyası**: Kullanıcılar ZIP'i açıp `.app` dosyasını Applications klasörüne kopyalayabilir

## Code Signing (İsteğe Bağlı)

Eğer App Store'a yüklemek veya Gatekeeper uyarılarını önlemek istiyorsanız:

1. Apple Developer hesabı gerekir
2. `package.json`'da signing ayarlarını yapın:
   ```json
   "mac": {
     "identity": "Developer ID Application: Your Name (TEAM_ID)",
     "hardenedRuntime": true,
     "gatekeeperAssess": true
   }
   ```

**Not:** Şu anda code signing kapalı (`forceCodeSigning: false`), bu yüzden ilk açılışta macOS güvenlik uyarısı verebilir. Kullanıcılar System Preferences > Security & Privacy > General'da "Open Anyway" seçeneğini seçebilir.

## Sorun Giderme

### "Xcode Command Line Tools" Hatası
```bash
xcode-select --install
```

### "Icon bulunamadı" Uyarısı
- Bu bir hata değil, varsayılan icon kullanılır
- Icon eklemek için `public/icon.icns` dosyası oluşturun

### Build Hataları
1. Node.js versiyonunu kontrol edin: `node -v` (18+ olmalı)
2. `npm run build` komutunun başarılı olduğundan emin olun
3. Console log'larını kontrol edin

### Uygulama Açılmıyor
1. Terminal'den çalıştırıp hata mesajlarını görün:
   ```bash
   /Applications/IPOS\ Data.app/Contents/MacOS/IPOS\ Data
   ```
2. Console.app'te log'ları kontrol edin

## Platform Karşılaştırması

| Özellik | Windows | macOS |
|---------|---------|-------|
| Build Komutu | `npm run electron:build:win` | `npm run electron:build:mac` |
| Output Format | NSIS Installer (.exe) | DMG + ZIP |
| Icon Format | .ico | .icns |
| Veritabanı Konumu | `%APPDATA%\ipos-data\data\database.db` | `~/Library/Application Support/ipos-data/data/database.db` |

## Notlar

- macOS build sadece macOS üzerinde alınabilir
- Cross-compilation (Windows'tan Mac build) mümkün değil
- Universal build (Intel + Apple Silicon) otomatik olarak oluşturulur
- Code signing olmadan da build alınabilir, ancak ilk açılışta güvenlik uyarısı verir

