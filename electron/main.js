const { app, BrowserWindow, ipcMain } = require('electron')
const path = require('path')
const { spawn, fork } = require('child_process')
const fs = require('fs')
const os = require('os')

let mainWindow = null
let nextProcess = null
let serverStarting = false

// Veritabanı path'ini belirle (AppData klasörü)
function getDatabasePath() {
  const appDataPath = app.getPath('userData')
  const dbDir = path.join(appDataPath, 'data')
  
  // Klasör yoksa oluştur
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true })
  }
  
  return path.join(dbDir, 'database.db')
}

// Environment variables ayarla
function setupEnvironment() {
  const dbPath = getDatabasePath()
  process.env.DATABASE_URL = `file:${dbPath}`
  process.env.NODE_ENV = app.isPackaged ? 'production' : 'development'
  process.env.ELECTRON = 'true'
  // Next.js standalone için PORT ayarla
  process.env.PORT = '3000'
  process.env.HOSTNAME = 'localhost'
}

function createWindow() {
  // Eğer pencere zaten varsa, yeni pencere oluşturma
  if (mainWindow) {
    mainWindow.focus()
    return
  }

  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
    icon: path.join(__dirname, '../public/logoipos.svg'),
  })

  // Development modunda Next.js dev server'ı kullan
  if (!app.isPackaged) {
    // Development modunda da admin kullanıcısını oluştur
    const http = require('http')
    setTimeout(() => {
      const initReq = http.get('http://localhost:3000/api/init', (initRes) => {
        let data = ''
        initRes.on('data', (chunk) => { data += chunk })
        initRes.on('end', () => {
          console.log('Admin initialization response (dev):', data)
        })
      })
      initReq.on('error', (err) => {
        console.error('Admin initialization error (dev):', err)
      })
      initReq.end()
    }, 2000) // 2 saniye bekle (dev server'ın başlaması için)
    
    mainWindow.loadURL('http://localhost:3000')
    // DevTools otomatik açılmasın
  } else {
    // Production modunda - DevTools otomatik açılmasın
    // Önce bir yükleme mesajı göster
    const loadingHtml = `
      <html>
        <head>
          <title>Yükleniyor...</title>
          <meta charset="utf-8">
        </head>
        <body style="font-family: Arial; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; background: #f0f0f0;">
          <div style="text-align: center;">
            <h1>Yükleniyor...</h1>
            <p>Server başlatılıyor, lütfen bekleyin...</p>
            <div id="status" style="margin-top: 20px; color: #666;"></div>
          </div>
          <script>
            let dots = 0;
            setInterval(() => {
              dots = (dots + 1) % 4;
              document.getElementById('status').textContent = 'Yükleniyor' + '.'.repeat(dots);
            }, 500);
          </script>
        </body>
      </html>
    `
    mainWindow.loadURL(`data:text/html,${encodeURIComponent(loadingHtml)}`)
    // Next.js standalone server'ı başlat (sadece bir kez)
    startNextServer()
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

function startNextServer() {
  // Eğer server zaten başlatılıyorsa veya çalışıyorsa, tekrar başlatma
  if (serverStarting || nextProcess) {
    console.log('Server already starting or running, skipping...')
    return
  }
  
  serverStarting = true
  
  // Electron build'de dosyalar resources/app.asar içinde veya resources klasöründe olabilir
  // __dirname electron/main.js'in bulunduğu yer (resources/app.asar veya resources/app)
  const appPath = app.getAppPath()
  const resourcesPath = process.resourcesPath || path.join(appPath, '..')
  const exeDir = path.dirname(process.execPath) // Exe'nin bulunduğu dizin (portable için önemli)
  
  console.log('=== Server Path Detection ===')
  console.log('App path:', appPath)
  console.log('Resources path:', resourcesPath)
  console.log('Exec path:', process.execPath)
  console.log('Exe directory:', exeDir)
  console.log('__dirname:', __dirname)
  
  // Standalone build'de server.js farklı bir yerde olabilir
  // Electron build'de dosyalar resources/app.asar veya resources/app.asar.unpacked içinde olabilir
  const possiblePaths = [
    // Windows/Linux: Asar unpacked içinde (en yaygın)
    path.join(resourcesPath, 'app.asar.unpacked', '.next/standalone/server.js'),
    path.join(resourcesPath, 'app.asar.unpacked', '.next/standalone/Desktop/ipos-excel-exe/server.js'),
    // macOS: .app bundle içinde
    path.join(resourcesPath, 'app.asar.unpacked', '.next/standalone/server.js'),
    path.join(resourcesPath, 'app.asar.unpacked', '.next/standalone/Desktop/ipos-excel-exe/server.js'),
    // Exe/App dizininden (portable için)
    path.join(exeDir, 'resources/app.asar.unpacked/.next/standalone/server.js'),
    path.join(exeDir, 'resources/app.asar.unpacked/.next/standalone/Desktop/ipos-excel-exe/server.js'),
    // macOS: .app/Contents/Resources içinden
    path.join(exeDir, '../Resources/app.asar.unpacked/.next/standalone/server.js'),
    path.join(exeDir, '../Resources/app.asar.unpacked/.next/standalone/Desktop/ipos-excel-exe/server.js'),
    // Asar içinde (eğer unpack edilmemişse)
    path.join(appPath, '.next/standalone/server.js'),
    path.join(appPath, '.next/standalone/Desktop/ipos-excel-exe/server.js'),
    // Resources içinde
    path.join(resourcesPath, 'app/.next/standalone/server.js'),
    path.join(resourcesPath, 'app/.next/standalone/Desktop/ipos-excel-exe/server.js'),
    // Development path
    path.join(__dirname, '../.next/standalone/server.js'),
    path.join(__dirname, '../.next/standalone/Desktop/ipos-excel-exe/server.js'),
  ]
  
  let serverPath = null
  let serverDir = null
  
  console.log('=== Searching for server.js ===')
  for (const possiblePath of possiblePaths) {
    const exists = fs.existsSync(possiblePath)
    console.log(`Checking: ${possiblePath}`)
    console.log(`  Exists: ${exists}`)
    if (exists) {
      serverPath = possiblePath
      serverDir = path.dirname(possiblePath)
      console.log(`✓ Found: ${serverPath}`)
      break
    }
  }
  
  if (!serverDir && serverPath) {
    serverDir = path.dirname(serverPath)
  }
  
  if (!serverPath) {
    serverStarting = false // Flag'i sıfırla
    console.error('❌ Next.js standalone server not found!')
    console.error('Searched paths:')
    possiblePaths.forEach(p => console.error(`  - ${p}`))
    
    // Daha detaylı hata mesajı
    const errorHtml = `
      <html>
        <head><title>Server Bulunamadı</title></head>
        <body style="font-family: Arial; padding: 20px;">
          <h1>❌ Next.js Server Bulunamadı</h1>
          <p><strong>App path:</strong> ${appPath}</p>
          <p><strong>Resources path:</strong> ${resourcesPath}</p>
          <p><strong>Exe directory:</strong> ${exeDir}</p>
          <h2>Aranan Path'ler:</h2>
          <ul>
            ${possiblePaths.map(p => `<li>${p}</li>`).join('')}
          </ul>
          <p><strong>Lütfen:</strong></p>
          <ul>
            <li>Uygulamayı yeniden build edin</li>
            <li>Dist klasörünün tamamını kopyaladığınızdan emin olun</li>
            <li>F12 ile DevTools açıp Console'da detaylı log'ları kontrol edin</li>
          </ul>
        </body>
      </html>
    `
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.loadURL(`data:text/html,${encodeURIComponent(errorHtml)}`)
    }
    return
  }

  console.log('=== Starting Server ===')
  console.log('Server path:', serverPath)
  console.log('Server directory:', serverDir)

  // Electron'un kendi Node.js runtime'ını kullan (portable için önemli)
  // fork() kullanarak Electron'un kendi Node.js runtime'ını kullanabiliriz
  // Bu tamamen portable çalışır ve sistemde Node.js yüklü olması gerekmez
  console.log('Using Electron\'s built-in Node.js runtime (fork)')

  // Next.js server'ı başlat
  const dbPath = getDatabasePath()
  console.log('Database path:', dbPath)
  
  // Environment variables
  const env = {
    ...process.env,
    PORT: '3000',
    HOSTNAME: 'localhost',
    DATABASE_URL: `file:${dbPath}`,
    ELECTRON: 'true',
    NODE_ENV: 'production',
  }
  
  // Windows'ta PATH'i ayarla
  if (process.platform === 'win32') {
    env.PATH = process.env.PATH || ''
  }
  
  // fork() için mutlak path gerekiyor
  const absoluteServerPath = path.resolve(serverPath)
  console.log('Starting server process using fork()...')
  console.log('Server path (absolute):', absoluteServerPath)
  console.log('Working directory:', serverDir)
  console.log('Database URL:', env.DATABASE_URL)
  
  // Server dosyasının var olduğunu tekrar kontrol et
  if (!fs.existsSync(absoluteServerPath)) {
    serverStarting = false
    console.error('❌ Server file does not exist:', absoluteServerPath)
    const errorHtml = `
      <html>
        <head><title>Server Dosyası Bulunamadı</title></head>
        <body style="font-family: Arial; padding: 20px;">
          <h1>❌ Server Dosyası Bulunamadı</h1>
          <p><strong>Server path:</strong> ${absoluteServerPath}</p>
          <p>F12 ile DevTools açıp Console'da detaylı log'ları kontrol edin.</p>
        </body>
      </html>
    `
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.loadURL(`data:text/html,${encodeURIComponent(errorHtml)}`)
    }
    return
  }
  
  try {
    // fork() kullanarak Electron'un kendi Node.js runtime'ını kullan
    // Bu tamamen portable çalışır ve sistemde Node.js yüklü olması gerekmez
    // fork() sadece JavaScript dosyaları için çalışır ve mutlak path gerektirir
    nextProcess = fork(absoluteServerPath, [], {
      cwd: serverDir,
      env: env,
      stdio: ['ignore', 'pipe', 'pipe', 'ipc'], // stdin ignore, stdout/stderr pipe, IPC channel
      silent: false, // stdout/stderr'i pipe'la (true olursa pipe'lanmaz)
    })
    
    console.log('✓ Server process forked, PID:', nextProcess.pid)
  } catch (forkError) {
    serverStarting = false
    console.error('❌ Failed to fork server process:', forkError)
    const errorHtml = `
      <html>
        <head><title>Server Başlatma Hatası</title></head>
        <body style="font-family: Arial; padding: 20px;">
          <h1>❌ Server Başlatma Hatası</h1>
          <p><strong>Hata:</strong> ${forkError.message}</p>
          <p><strong>Server path:</strong> ${absoluteServerPath}</p>
          <p><strong>Working directory:</strong> ${serverDir}</p>
          <p>F12 ile DevTools açıp Console'da detaylı log'ları kontrol edin.</p>
        </body>
      </html>
    `
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.loadURL(`data:text/html,${encodeURIComponent(errorHtml)}`)
    }
    return
  }

  // Log'ları göster
  nextProcess.stdout.on('data', (data) => {
    const output = data.toString().trim()
    if (output) {
      console.log(`[Next.js] ${output}`)
      // Server başladı mesajını kontrol et
      if (output.includes('Ready') || output.includes('started') || output.includes('localhost:3000') || output.includes('Listening')) {
        console.log('✓ Server appears to be ready!')
      }
    }
  })

  nextProcess.stderr.on('data', (data) => {
    const output = data.toString().trim()
    if (output) {
      console.error(`[Next.js Error] ${output}`)
      // Hata mesajlarını kontrol et
      if (output.includes('EADDRINUSE') || output.includes('port 3000')) {
        console.error('❌ Port 3000 is already in use!')
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.loadURL('data:text/html,<html><head><title>Port Hatası</title></head><body style="font-family: Arial; padding: 20px;"><h1>Port 3000 Kullanımda</h1><p>Port 3000 başka bir uygulama tarafından kullanılıyor. Lütfen diğer uygulamayı kapatıp tekrar deneyin.</p></body></html>')
        }
      }
    }
  })

  nextProcess.on('error', (error) => {
    serverStarting = false // Flag'i sıfırla
    nextProcess = null
    console.error('❌ Failed to start Next.js server:', error)
    console.error('Error code:', error.code)
    console.error('Error message:', error.message)
    
    const errorHtml = `
      <html>
        <head><title>Server Başlatma Hatası</title></head>
        <body style="font-family: Arial; padding: 20px;">
          <h1>❌ Server Başlatma Hatası</h1>
          <p><strong>Hata:</strong> ${error.message}</p>
          <p><strong>Kod:</strong> ${error.code || 'N/A'}</p>
          <p><strong>Server path:</strong> ${serverPath}</p>
          <p><strong>Server directory:</strong> ${serverDir}</p>
          <h2>Olası Çözümler:</h2>
          <ul>
            <li>Server dosyasının var olduğundan emin olun: ${serverPath}</li>
            <li>F12 ile DevTools açıp Console'da detaylı log'ları kontrol edin</li>
            <li>Uygulamayı yönetici olarak çalıştırmayı deneyin</li>
            <li>Uygulamayı yeniden build edin</li>
          </ul>
        </body>
      </html>
    `
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.loadURL(`data:text/html,${encodeURIComponent(errorHtml)}`)
    }
  })

  // Server'ın başlamasını bekle - daha uzun süre bekle
  let retries = 0
  const maxRetries = 60 // 60 saniye bekle (daha uzun süre)
  let checkServerInterval = null
  let serverReady = false
  
  nextProcess.on('exit', (code, signal) => {
    serverStarting = false
    console.log(`Next.js server exited with code ${code}, signal ${signal}`)
    if (code !== 0 && code !== null) {
      console.error('Server exited with error code:', code)
      if (mainWindow && !mainWindow.isDestroyed() && checkServerInterval) {
        // Eğer server beklenmeden kapandıysa hata göster
        stopChecking()
        const errorHtml = `
          <html>
            <head><title>Server Kapandı</title></head>
            <body style="font-family: Arial; padding: 20px;">
              <h1>❌ Server Beklenmeden Kapandı</h1>
              <p><strong>Exit code:</strong> ${code}</p>
              <p>F12 ile DevTools açıp Console'da detaylı log'ları kontrol edin.</p>
            </body>
          </html>
        `
        mainWindow.loadURL(`data:text/html,${encodeURIComponent(errorHtml)}`)
      }
    }
  })
  
  // Yardımcı fonksiyonlar
  function stopChecking() {
    if (checkServerInterval) {
      clearInterval(checkServerInterval)
      checkServerInterval = null
    }
  }
  
  function showServerError(reason) {
    serverStarting = false
    console.error('❌ Server did not start:', reason)
    
    const errorHtml = `
      <html>
        <head><title>Server Başlatılamadı</title></head>
        <body style="font-family: Arial; padding: 20px;">
          <h1>❌ Server Başlatılamadı</h1>
          <p><strong>Sebep:</strong> ${reason}</p>
          <p>Next.js server başlatılamadı. Lütfen:</p>
          <ul>
            <li>Uygulamayı yeniden başlatın</li>
            <li>F12 ile DevTools açıp Console'da hata mesajlarını kontrol edin</li>
            <li>Port 3000'in kullanımda olmadığından emin olun</li>
          </ul>
          <p><strong>Server path:</strong> ${serverPath}</p>
          <p><strong>Server directory:</strong> ${serverDir}</p>
        </body>
      </html>
    `
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.loadURL(`data:text/html,${encodeURIComponent(errorHtml)}`)
    }
  }
  
  function checkServer() {
    if (serverReady) return
    
    retries++
    console.log(`Checking server... (attempt ${retries}/${maxRetries})`)
    
    // Process'in hala çalıştığını kontrol et
    if (!nextProcess || nextProcess.killed) {
      console.error('Server process is not running!')
      if (retries >= maxRetries) {
        stopChecking()
        showServerError('Server process beklenmeden kapandı')
      }
      return
    }
    
    const http = require('http')
    const req = http.get('http://localhost:3000', { timeout: 2000 }, (res) => {
      // Status code kontrolü - 200-399 arası başarılı sayılır
      if (res.statusCode >= 200 && res.statusCode < 400) {
        res.resume() // Response'u tüket
        
        if (!serverReady) {
          serverReady = true
          stopChecking()
          serverStarting = false
          console.log('✓ Server is ready!')
          
          // Admin kullanıcısını oluştur (async, sayfayı bekletmeden)
          const initReq = http.get('http://localhost:3000/api/init', { timeout: 5000 }, (initRes) => {
            let data = ''
            initRes.on('data', (chunk) => { data += chunk })
            initRes.on('end', () => {
              console.log('Admin initialization response:', data)
            })
            initRes.resume()
          })
          
          initReq.on('error', (err) => {
            console.error('Admin initialization error (non-critical):', err.message)
          })
          
          initReq.on('timeout', () => {
            initReq.destroy()
            console.warn('Admin initialization timeout (non-critical)')
          })
          
          initReq.end()
          
          // Admin init'i beklemeden sayfayı yükle
          setTimeout(() => {
            if (mainWindow && !mainWindow.isDestroyed()) {
              console.log('Loading application URL...')
              mainWindow.loadURL('http://localhost:3000')
            }
          }, 500) // 500ms bekle (server'ın tam hazır olması için)
        }
      } else {
        console.log(`Server responded with status ${res.statusCode}, retrying...`)
        res.resume() // Response'u tüket
        if (retries >= maxRetries) {
          stopChecking()
          showServerError(`Server ${res.statusCode} status code döndürüyor`)
        }
      }
    })
    
    req.on('error', (err) => {
      console.log(`Server check failed (attempt ${retries}): ${err.message}`)
      if (retries >= maxRetries) {
        stopChecking()
        showServerError(`Server bağlantı hatası: ${err.message}`)
      }
    })
    
    req.on('timeout', () => {
      req.destroy()
      console.log(`Server check timeout (attempt ${retries})`)
      if (retries >= maxRetries) {
        stopChecking()
        showServerError('Server yanıt vermiyor (timeout)')
      }
    })
  }
  
  // İlk kontrolü hemen yap (server hızlı başlayabilir)
  setTimeout(() => {
    checkServer()
  }, 2000) // 2 saniye sonra ilk kontrol
  
  // Sonra her saniye kontrol et
  checkServerInterval = setInterval(() => {
    if (!serverReady) {
      checkServer()
    }
  }, 1000)
}

// Aynı uygulamanın birden fazla instance'ını engelle
const gotTheLock = app.requestSingleInstanceLock()

if (!gotTheLock) {
  // Eğer başka bir instance zaten çalışıyorsa, bu instance'ı kapat
  app.quit()
} else {
  // İkinci instance başlatıldığında (kullanıcı exe'ye tekrar tıkladığında)
  app.on('second-instance', () => {
    // Pencere varsa focus et, yoksa yeni pencere oluştur
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    } else {
      createWindow()
    }
  })

  app.whenReady().then(() => {
    setupEnvironment()
    createWindow()

    app.on('activate', () => {
      // macOS'ta dock'tan tıklandığında
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow()
      } else {
        // Pencere varsa focus et
        if (mainWindow) {
          mainWindow.focus()
        }
      }
    })
  })
}

app.on('window-all-closed', () => {
  if (nextProcess) {
    nextProcess.kill()
    nextProcess = null
  }
  
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', () => {
  if (nextProcess) {
    nextProcess.kill()
    nextProcess = null
  }
})

// IPC handlers
ipcMain.handle('get-database-path', () => {
  return getDatabasePath()
})

ipcMain.handle('get-app-version', () => {
  return app.getVersion()
})

// PDF oluşturma için IPC handler
ipcMain.handle('generate-pdf', async (event, html) => {
  const { BrowserWindow } = require('electron')
  return new Promise((resolve, reject) => {
    try {
      const pdfWindow = new BrowserWindow({
        show: false,
        width: 1200,
        height: 800,
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true,
          webSecurity: false, // Logo yüklemesi için
        },
      })

      // HTML'i data URL olarak yükle
      const dataUrl = `data:text/html;charset=utf-8,${encodeURIComponent(html)}`
      pdfWindow.loadURL(dataUrl)

      let resolved = false

      pdfWindow.webContents.on('did-finish-load', () => {
        if (resolved) return
        // Sayfanın tamamen yüklenmesini bekle (logo vs için)
        setTimeout(() => {
          pdfWindow.webContents.printToPDF({
            marginsType: 0, // Default margins (1 inch = 72 points)
            pageSize: 'A4',
            printBackground: true,
            printSelectionOnly: false,
            landscape: false,
          }).then((data) => {
            if (resolved) return
            resolved = true
            pdfWindow.close()
            // Buffer'ı Uint8Array'e çevir
            const buffer = Buffer.from(data)
            resolve(Array.from(buffer))
          }).catch((error) => {
            if (resolved) return
            resolved = true
            pdfWindow.close()
            console.error('PDF oluşturma hatası:', error)
            reject(new Error(`PDF oluşturulamadı: ${error.message}`))
          })
        }, 1000) // Logo yüklenmesi için daha uzun bekleme
      })

      pdfWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
        if (resolved) return
        resolved = true
        pdfWindow.close()
        console.error('Sayfa yükleme hatası:', errorCode, errorDescription)
        reject(new Error(`Sayfa yüklenemedi: ${errorDescription}`))
      })

      // Timeout ekle
      setTimeout(() => {
        if (!resolved) {
          resolved = true
          pdfWindow.close()
          reject(new Error('PDF oluşturma zaman aşımına uğradı'))
        }
      }, 30000) // 30 saniye timeout
    } catch (error) {
      reject(new Error(`PDF oluşturma başlatılamadı: ${error.message}`))
    }
  })
})

