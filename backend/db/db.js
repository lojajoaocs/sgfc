import { PrismaClient } from '@prisma/client'
import { withAccelerate } from '@prisma/extension-accelerate'

// Check if we're using Accelerate (has prisma:// protocol)
const useAccelerate = process.env.DATABASE_URL?.startsWith('prisma://');

export const prisma = useAccelerate 
  ? new PrismaClient().$extends(withAccelerate())
  : new PrismaClient();

export default prisma;