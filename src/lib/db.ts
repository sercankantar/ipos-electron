import { PrismaClient } from '@prisma/client'
import { getDatabaseUrl } from './db-path'
import fs from 'fs'
import path from 'path'

// Veritabanı path'ini ayarla
const dbUrl = process.env.DATABASE_URL || getDatabaseUrl()

// Veritabanı dosyasının bulunduğu klasörü oluştur
const dbPath = dbUrl.replace('file:', '')
const dbDir = path.dirname(dbPath)
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true })
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: {
      db: {
        url: dbUrl,
      },
    },
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

