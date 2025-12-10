# IPOS Data - Excel Yönetim Uygulaması

Excel dosyalarını yükleyip yönetebileceğiniz, filtreleyip PDF/Excel olarak export edebileceğiniz masaüstü uygulaması.

## 🚀 Özellikler

- ✅ Excel dosyası yükleme ve parse etme
- ✅ Veri filtreleme ve arama
- ✅ PDF export (Electron'un kendi Chromium'u ile)
- ✅ Excel export
- ✅ Kullanıcı yönetimi
- ✅ Lokal SQLite veritabanı
- ✅ Electron masaüstü uygulaması (.exe)

## 📦 Kurulum

### Gereksinimler

- Node.js 18+
- npm veya yarn

### Adımlar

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

## 🖥️ Masaüstü Uygulaması (Electron)

### Development Modu

```bash
npm run electron:dev
```

### Production Build (.exe)

```bash
npm run electron:build
```

Build sonrası `.exe` dosyası `dist/` klasöründe oluşturulur.

Detaylı kurulum için: [`ELECTRON_SETUP.md`](./ELECTRON_SETUP.md)

## 🌐 Web Uygulaması

### Development

```bash
npm run dev
```

### Production

```bash
npm run build
npm start
```

## 📁 Veritabanı

Veritabanı dosyası şu konumda saklanır:

- **Windows**: `%APPDATA%\ipos-data\data\database.db`
- **macOS**: `~/Library/Application Support/ipos-data/data/database.db`
- **Linux**: `~/.config/ipos-data/data/database.db`

## 🔧 Teknolojiler

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes
- **Veritabanı**: SQLite (Prisma ORM)
- **Masaüstü**: Electron
- **PDF**: Electron'un kendi Chromium'u
- **Excel**: xlsx

## 📝 Notlar

- Development modunda veritabanı proje root'unda `database.db` olarak oluşturulur
- Production build'de veritabanı AppData klasöründe saklanır
- Varsayılan admin kullanıcısı: `admin` / `admin`
