# Electron Masaüstü Uygulaması Kurulum Rehberi

Bu proje artık Electron ile masaüstü uygulaması olarak çalışabilir. Veritabanı lokal SQLite olarak saklanır.

## Gereksinimler

- Node.js 18+ 
- npm veya yarn

## Kurulum

1. Bağımlılıkları yükleyin:
```bash
npm install
```

2. Prisma client'ı generate edin:
```bash
npm run prisma:generate
```

3. SQLite veritabanı için migration oluşturun:
```bash
npm run prisma:migrate
```

4. İlk admin kullanıcısını oluşturun:
```bash
npm run create-admin
```

## Development Modu

Electron uygulamasını development modunda çalıştırmak için:

```bash
npm run electron:dev
```

Bu komut:
- Next.js dev server'ı başlatır (http://localhost:3000)
- Electron penceresini açar
- Hot reload aktif olur

## Production Build

### 1. Next.js Build

```bash
npm run build
```

Bu komut:
- Prisma client'ı generate eder
- Next.js standalone build oluşturur

### 2. Electron Build (.exe)

```bash
npm run electron:build
```

Bu komut:
- `.next/standalone` klasörünü kullanarak Electron uygulamasını paketler
- `dist/` klasöründe `.exe` dosyası oluşturur

### 3. Test Build (paketlemeden)

```bash
npm run electron:pack
```

Bu komut uygulamayı paketler ama installer oluşturmaz.

## Veritabanı

Veritabanı dosyası şu konumda saklanır:

- **Windows**: `%APPDATA%\ipos-data\data\database.db`
- **macOS**: `~/Library/Application Support/ipos-data/data/database.db`
- **Linux**: `~/.config/ipos-data/data/database.db`

## Özellikler

- ✅ Lokal SQLite veritabanı
- ✅ Electron ile masaüstü uygulaması
- ✅ PDF export (Electron'un kendi Chromium'u ile)
- ✅ Excel export
- ✅ Kullanıcı yönetimi
- ✅ Veri filtreleme ve arama

## Sorun Giderme

### Veritabanı bulunamıyor

Veritabanı dosyası otomatik olarak oluşturulur. Eğer sorun yaşıyorsanız:

1. AppData klasörünün yazılabilir olduğundan emin olun
2. Migration'ı tekrar çalıştırın: `npm run prisma:migrate`

### PDF export çalışmıyor

PDF export Electron'un kendi Chromium'unu kullanır. Eğer sorun yaşıyorsanız:

1. Electron'un düzgün yüklendiğinden emin olun
2. Console'da hata mesajlarını kontrol edin

### Build hatası

1. `npm run build` komutunun başarılı olduğundan emin olun
2. `.next/standalone` klasörünün oluşturulduğunu kontrol edin
3. Prisma client'ın generate edildiğinden emin olun

## Notlar

- Development modunda veritabanı proje root'unda `database.db` olarak oluşturulur
- Production build'de veritabanı AppData klasöründe saklanır
- Supabase bağımlılıkları kaldırılmıştır
- Puppeteer bağımlılıkları kaldırılmıştır (Electron'un kendi Chromium'u kullanılıyor)

