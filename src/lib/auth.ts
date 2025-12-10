import { prisma } from '@/lib/db'
import bcrypt from 'bcryptjs'

export async function authenticateUser(username: string, password: string) {
  try {
    const user = await prisma.user.findUnique({
      where: { username },
    })

    if (!user) {
      return null
    }

    // bcrypt ile şifre kontrolü
    const isPasswordValid = await bcrypt.compare(password, user.password)

    if (!isPasswordValid) {
      return null
    }

    // Şifreyi döndürmeden kullanıcı bilgilerini döndür
    const { password: _, ...userWithoutPassword } = user
    return userWithoutPassword
  } catch (error) {
    console.error('Authentication error:', error)
    return null
  }
}

export async function createAdminUser() {
  try {
    console.log('Checking for admin user...')
    const existingUser = await prisma.user.findUnique({
      where: { username: 'admin' },
    })

    if (!existingUser) {
      console.log('Admin user not found, creating...')
      const hashedPassword = await bcrypt.hash('admin', 10)
      
      const newUser = await prisma.user.create({
        data: {
          username: 'admin',
          password: hashedPassword,
          role: 'admin',
        },
      })
      
      console.log('Admin user created successfully:', newUser.id)
      return newUser
    } else {
      console.log('Admin user already exists')
      return existingUser
    }
  } catch (error: any) {
    console.error('Error creating admin user:', error)
    console.error('Error details:', {
      code: error.code,
      message: error.message,
      meta: error.meta
    })
    throw error
  }
}

