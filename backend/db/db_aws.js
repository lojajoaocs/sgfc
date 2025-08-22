import { PrismaClient } from '@prisma/client'
import { withAccelerate } from '@prisma/extension-accelerate'

// Check if we're using Accelerate (has prisma:// protocol)
const useAccelerate = process.env.DATABASE_URL?.startsWith('prisma://');

// AWS RDS specific configuration
const isAWS = process.env.DATABASE_URL?.includes('rds.amazonaws.com');

const prismaConfig = {
  log: ['warn', 'error'],
  ...(isAWS && {
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  })
};

let prismaInstance = useAccelerate 
  ? new PrismaClient(prismaConfig).$extends(withAccelerate())
  : new PrismaClient(prismaConfig);

// Enhanced connection helper for AWS RDS
const connectWithRetry = async (retries = 3) => {
  for (let i = 0; i < retries; i++) {
    try {
      await prismaInstance.$connect();
      return;
    } catch (error) {
      console.warn(`Connection attempt ${i + 1} failed:`, error.message);
      if (i === retries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
    }
  }
};

// Create proxy with AWS RDS reconnection logic
export const prisma = new Proxy(prismaInstance, {
  get(target, prop) {
    if (typeof target[prop] === 'function') {
      return async (...args) => {
        try {
          return await target[prop](...args);
        } catch (error) {
          if (error.message.includes('Engine is not yet connected') || 
              error.message.includes('Connection is not available')) {
            console.warn('Database disconnected, reconnecting...');
            
            try {
              await target.$disconnect();
            } catch {}
            
            // Recreate client for AWS RDS
            prismaInstance = useAccelerate 
              ? new PrismaClient(prismaConfig).$extends(withAccelerate())
              : new PrismaClient(prismaConfig);
            
            await connectWithRetry();
            return await prismaInstance[prop](...args);
          }
          throw error;
        }
      };
    }
    return target[prop];
  }
});

// Initial connection
connectWithRetry().catch(console.error);

export default prisma;