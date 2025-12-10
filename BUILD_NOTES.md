# Build Notları

## Beyaz Ekran Sorunu

Eğer exe açıldığında beyaz ekran görüyorsanız:

1. **DevTools'u açın** (F12 veya Ctrl+Shift+I) - Console'da hata mesajlarını görebilirsiniz
2. **Console'da şu log'ları arayın:**
   - "App path: ..."
   - "Resources path: ..."
   - "Starting Next.js server from: ..."
   - "Server is ready, loading URL..."

## Olası Sorunlar ve Çözümler

### 1. Server.js Bulunamıyor
- Console'da "Next.js standalone server not found!" hatası görüyorsanız
- `dist/win-unpacked/resources/app.asar.unpacked/.next/standalone/` klasörünü kontrol edin
- Eğer yoksa, build'i yeniden yapın

### 2. Port 3000 Kullanımda
- Başka bir uygulama port 3000'i kullanıyor olabilir
- Electron main.js'de PORT'u değiştirebilirsiniz

### 3. Veritabanı Hatası
- Console'da Prisma/veritabanı hatası görüyorsanız
- `%APPDATA%\ipos-data\data\database.db` dosyasının oluşturulduğunu kontrol edin

### 4. CSS Dosyaları Yüklenmiyor
- Eğer sayfa açılıyor ama stiller uygulanmıyorsa (CSS yüklenmiyor)
- DevTools'da Network sekmesinde CSS dosyalarının 404 hatası verdiğini kontrol edin
- Build sonrası `scripts/copy-static-files.js` script'i otomatik olarak CSS dosyalarını doğru yere kopyalar
- `dist/win-unpacked/resources/app.asar.unpacked/.next/standalone/Desktop/ipos-excel-exe/.next/static/` klasöründe CSS dosyalarının olduğunu kontrol edin
- Eğer yoksa, build log'larında "Static dosyaları kopyalanıyor" mesajını kontrol edin
- Build'i yeniden yapın: `npm run build && npx electron-builder --dir --config.win.sign=false`

## Test Etmek İçin

1. Exe'yi çalıştırın
2. DevTools'u açın (F12)
3. Console sekmesine gidin
4. Hata mesajlarını kontrol edin
5. Network sekmesinde `http://localhost:3000` isteklerini kontrol edin

## Build Komutları

```bash
# Next.js build
npm run build

# Electron unpacked build (test için)
$env:CSC_IDENTITY_AUTO_DISCOVERY='false'
npx electron-builder --dir --config.win.sign=false

# Electron installer build (code signing hatası olabilir)
$env:CSC_IDENTITY_AUTO_DISCOVERY='false'
npm run electron:build
```

## macOS Build

macOS için build almak için bir Mac gereklidir (cross-platform build mümkün değil).

### Build Komutları

```bash
# Test build (unpacked)
npm run electron:pack:mac

# Production build (DMG + ZIP)
npm run electron:build:mac
```

Detaylı bilgi için `BUILD_MACOS.md` dosyasına bakın.

## Dosya Yapısı

### Windows Build Sonrası:
- `dist/win-unpacked/IPOS Data.exe` - Ana uygulama
- `dist/win-unpacked/resources/app.asar` - Paketlenmiş dosyalar
- `dist/win-unpacked/resources/app.asar.unpacked/` - Unpacked dosyalar (standalone build)

### macOS Build Sonrası:
- `dist/mac/IPOS Data.app` - Ana uygulama (unpacked)
- `dist/IPOS Data-x64.dmg` - Intel Mac'ler için DMG installer
- `dist/IPOS Data-arm64.dmg` - Apple Silicon Mac'ler için DMG installer
- `dist/IPOS Data-x64.zip` - Intel Mac'ler için ZIP
- `dist/IPOS Data-arm64.zip` - Apple Silicon Mac'ler için ZIP

