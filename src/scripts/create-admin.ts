import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import 'dotenv/config'
import { getDatabaseUrl } from '../lib/db-path'

const dbUrl = process.env.DATABASE_URL || getDatabaseUrl()

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: dbUrl,
    },
  },
})

async function main() {
  try {
    const existingUser = await prisma.user.findUnique({
      where: { username: 'admin' },
    })

    if (!existingUser) {
      const hashedPassword = await bcrypt.hash('admin', 10)
      
      await prisma.user.create({
        data: {
          username: 'admin',
          password: hashedPassword,
          role: 'admin',
        },
      })
      
      console.log('✅ Admin user created successfully')
      console.log('Username: admin')
      console.log('Password: admin')
    } else {
      console.log('⚠️  Admin user already exists')
    }
  } catch (error) {
    console.error('❌ Error creating admin user:', error)
  } finally {
    await prisma.$disconnect()
  }
}

main()

