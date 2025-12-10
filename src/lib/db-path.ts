import path from 'path'
import os from 'os'

/**
 * Veritabanı path'ini belirler
 * Electron ortamında AppData klasörünü, web ortamında ise geçici klasörü kullanır
 */
export function getDatabasePath(): string {
  // Electron ortamında (process.versions.electron varsa veya ELECTRON env var)
  const isElectron = typeof process !== 'undefined' && (process.versions?.electron || process.env.ELECTRON === 'true')
  
  if (isElectron) {
    // Electron main process'ten path alınacak, şimdilik fallback
    const appDataPath = process.env.APPDATA || 
      (process.platform === 'darwin' 
        ? path.join(os.homedir(), 'Library', 'Application Support')
        : process.platform === 'linux'
        ? path.join(os.homedir(), '.config')
        : path.join(os.homedir(), 'AppData', 'Roaming'))
    
    const dbDir = path.join(appDataPath, 'ipos-data', 'data')
    return path.join(dbDir, 'database.db')
  }

  // Web/Node.js ortamında
  if (process.env.DATABASE_URL) {
    // Eğer DATABASE_URL file:// ile başlıyorsa, path'i çıkar
    if (process.env.DATABASE_URL.startsWith('file:')) {
      return process.env.DATABASE_URL.replace('file:', '')
    }
    // Direkt path ise
    if (!process.env.DATABASE_URL.includes('://')) {
      return process.env.DATABASE_URL
    }
  }

  // Fallback: proje root'unda database.db
  return path.join(process.cwd(), 'database.db')
}

/**
 * DATABASE_URL environment variable'ını oluşturur
 */
export function getDatabaseUrl(): string {
  const dbPath = getDatabasePath()
  return `file:${dbPath}`
}

