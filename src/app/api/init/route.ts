import { NextResponse } from 'next/server'
import { createAdminUser } from '@/lib/auth'
import { prisma } from '@/lib/db'

export const runtime = 'nodejs'

async function ensureDatabase() {
  try {
    // Veritabanı bağlantısını test et
    await prisma.$connect()
    // Tabloların var olup olmadığını kontrol et
    await prisma.user.findFirst()
    return { ready: true, migrated: true }
  } catch (error: any) {
    console.error('Database connection error:', error)
    // Eğer tablo yoksa schema'yı push et
    if (error.code === 'P2021' || error.message?.includes('does not exist') || error.message?.includes('no such table')) {
      console.log('Database tables not found, attempting to create tables...')
      
      try {
        // Manuel tablo oluşturma
        await prisma.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS "users" (
            "id" TEXT NOT NULL PRIMARY KEY,
            "username" TEXT NOT NULL UNIQUE,
            "password" TEXT NOT NULL,
            "role" TEXT NOT NULL DEFAULT 'admin',
            "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
          );
        `)
        await prisma.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS "uploads" (
            "id" TEXT NOT NULL PRIMARY KEY,
            "filename" TEXT NOT NULL,
            "fileHash" TEXT NOT NULL UNIQUE,
            "rowCount" INTEGER NOT NULL,
            "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "createdById" TEXT,
            "columnsOrder" TEXT
          );
        `)
        await prisma.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS "upload_rows" (
            "id" TEXT NOT NULL PRIMARY KEY,
            "uploadId" TEXT NOT NULL,
            "rowIndex" INTEGER NOT NULL,
            "columns" TEXT NOT NULL,
            "raw" TEXT NOT NULL,
            "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE("uploadId", "rowIndex"),
            FOREIGN KEY ("uploadId") REFERENCES "uploads"("id") ON DELETE CASCADE ON UPDATE CASCADE
          );
        `)
        console.log('Tables created successfully')
        await prisma.$connect()
        await prisma.user.findFirst()
        return { ready: true, migrated: true }
      } catch (createError: any) {
        console.error('Table creation error:', createError)
        return { ready: false, migrated: false, error: createError.message }
      }
    }
    throw error
  }
}

export async function POST() {
  try {
    console.log('Initialization started...')
    
    // Veritabanını kontrol et
    const dbStatus = await ensureDatabase()
    if (!dbStatus.ready) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'Database not ready. Please check logs.',
          error: dbStatus.error
        },
        { status: 500 }
      )
    }
    
    if (dbStatus.migrated) {
      console.log('Database is ready and tables are created')
    }
    
    // Admin kullanıcısını oluştur
    await createAdminUser()
    
    // Kontrol et
    const admin = await prisma.user.findUnique({
      where: { username: 'admin' }
    })
    
    if (admin) {
      console.log('Admin user verified:', admin.username)
      return NextResponse.json({ 
        success: true, 
        message: 'Admin user initialized',
        adminExists: true
      })
    } else {
      console.error('Admin user creation failed - user not found after creation')
      return NextResponse.json(
        { success: false, message: 'Admin user creation failed' },
        { status: 500 }
      )
    }
  } catch (error: any) {
    console.error('Init error:', error)
    return NextResponse.json(
      { 
        success: false, 
        message: 'Initialization error',
        error: error.message || String(error)
      },
      { status: 500 }
    )
  }
}

// GET isteği için de çalışsın (daha kolay çağrı için)
export async function GET() {
  return POST()
}

