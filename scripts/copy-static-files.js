const fs = require('fs');
const path = require('path');

// Electron-builder afterPack hook
// Bu script, build sonrası static dosyaları doğru yere kopyalar
module.exports = async function(context) {
  const { appOutDir } = context;
  const resourcesPath = path.join(appOutDir, 'resources');
  const standalonePath = path.join(resourcesPath, 'app.asar.unpacked', '.next', 'standalone');
  
  // Standalone klasörünün var olup olmadığını kontrol et
  if (!fs.existsSync(standalonePath)) {
    console.warn(`Standalone klasörü bulunamadı: ${standalonePath}`);
    return;
  }
  
  // Standalone klasörü içindeki proje klasörünü bul
  const standaloneDirs = fs.readdirSync(standalonePath, { withFileTypes: true })
    .filter(dirent => dirent.isDirectory())
    .map(dirent => dirent.name);
  
  if (standaloneDirs.length === 0) {
    console.warn('Standalone klasörü içinde proje klasörü bulunamadı');
    return;
  }
  
  let projectDir = null;
  
  // Eğer Desktop klasörü varsa, içindeki proje klasörünü bul
  if (standaloneDirs[0] === 'Desktop') {
    const desktopPath = path.join(standalonePath, 'Desktop');
    const desktopDirs = fs.readdirSync(desktopPath, { withFileTypes: true })
      .filter(dirent => dirent.isDirectory())
      .map(dirent => dirent.name);
    
    if (desktopDirs.length > 0) {
      projectDir = path.join(desktopPath, desktopDirs[0]);
    }
  } else {
    // İlk klasörü proje klasörü olarak kabul et
    projectDir = path.join(standalonePath, standaloneDirs[0]);
  }
  
  if (!projectDir) {
    console.warn('Proje klasörü bulunamadı');
    return;
  }
  
  // Static dosyaların kaynağı: root'taki .next/static klasörü
  // Build sırasında bu klasör mevcut olmalı
  const rootStaticSource = path.join(process.cwd(), '.next', 'static');
  const staticTarget = path.join(projectDir, '.next', 'static');
  
  if (!fs.existsSync(rootStaticSource)) {
    console.warn(`Static kaynak klasörü bulunamadı: ${rootStaticSource}`);
    console.warn('Lütfen önce "npm run build" komutunu çalıştırdığınızdan emin olun');
    return;
  }
  
  // Static klasörünü kopyala
  console.log(`Static dosyaları kopyalanıyor: ${rootStaticSource} -> ${staticTarget}`);
  copyRecursiveSync(rootStaticSource, staticTarget);
  console.log('Static dosyaları başarıyla kopyalandı');
};

// Recursive copy function
function copyRecursiveSync(src, dest) {
  const exists = fs.existsSync(src);
  const stats = exists && fs.statSync(src);
  const isDirectory = exists && stats.isDirectory();
  
  if (isDirectory) {
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    fs.readdirSync(src).forEach(childItemName => {
      copyRecursiveSync(
        path.join(src, childItemName),
        path.join(dest, childItemName)
      );
    });
  } else {
    fs.copyFileSync(src, dest);
  }
}

