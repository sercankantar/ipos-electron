import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const headers: string[] = body.headers || []
    const rows: string[][] = body.rows || []
    if (!headers.length || !rows.length) {
      return NextResponse.json({ message: 'Veri bulunamadı' }, { status: 400 })
    }

    // Logo için base64 veya data URL kullan (Electron için daha güvenilir)
    // Electron ortamında logo'yu base64 olarak inline edelim
    let logoData = ''
    try {
      const fs = require('fs')
      const path = require('path')
      const logoPath = path.join(process.cwd(), 'public', 'logoipos.svg')
      if (fs.existsSync(logoPath)) {
        const logoContent = fs.readFileSync(logoPath, 'utf-8')
        logoData = `data:image/svg+xml;base64,${Buffer.from(logoContent).toString('base64')}`
      }
    } catch (e) {
      // Logo yüklenemezse boş bırak
      console.warn('Logo yüklenemedi:', e)
    }

    const html = `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Filtre Sonucu</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, Helvetica, sans-serif; margin: 24px; color: #111827; }
    .header { display: flex; align-items: center; gap: 16px; margin-bottom: 16px; }
    .logo { height: 36px; max-width: 200px; }
    .title { font-size: 18px; font-weight: 700; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th, td { border: 1px solid #e5e7eb; padding: 8px 10px; font-size: 12px; text-align: left; vertical-align: top; }
    thead th { background: #f3f4f6; font-weight: 600; }
    tbody tr:nth-child(even) { background: #fafafa; }
    @media print {
      body { margin: 0; }
    }
  </style>
  </head>
<body>
  <div class="header">
    ${logoData ? `<img class="logo" src="${logoData}" alt="IPOS" />` : '<div class="title">IPOS</div>'}
    <div class="title">Filtrelenen Kayıtlar</div>
  </div>
  <table>
    <thead>
      <tr>
        ${headers.map((h)=>`<th>${escapeHtml(h)}</th>`).join('')}
      </tr>
    </thead>
    <tbody>
      ${rows.map((r)=>`<tr>${r.map((c)=>`<td>${escapeHtml(String(c ?? ''))}</td>`).join('')}</tr>`).join('')}
    </tbody>
  </table>
</body>
</html>`

    // Her zaman HTML döndür - Electron kontrolü client-side'da yapılacak
    // Electron ortamında client-side Electron API kullanacak
    // Web ortamında ise fallback olarak window.print() kullanılabilir
    return NextResponse.json({ 
      html,
      electron: false // Client-side'da kontrol edilecek
    }, {
      headers: {
        'Content-Type': 'application/json',
      },
    })
  } catch (e) {
    console.error('html-pdf error:', e)
    return NextResponse.json({ message: 'PDF oluşturulamadı' }, { status: 500 })
  }
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

async function renderHtmlToPdf(html: string): Promise<Uint8Array> {
  // Web ortamı için fallback - basit bir çözüm
  // Not: Electron'da bu fonksiyon kullanılmayacak
  throw new Error('PDF oluşturma sadece Electron ortamında desteklenmektedir')
}


