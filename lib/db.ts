import {PrismaClient} from '@/generated/prisma/client'
import {PrismaPg} from '@prisma/adapter-pg'

// the server bundles load this module more than once, so the client lives on globalThis and every bundle shares one pool
const globalForPrisma = global as unknown as {
    prisma?: PrismaClient
}

// pages run their queries in parallel, so the pool is what bounds the load on the database.
// queries past the cap wait in line, and a request that cannot get a connection fails instead of waiting forever.
const createPrismaClient = () => new PrismaClient({
    adapter: new PrismaPg({
        connectionString: process.env.DATABASE_URL,
        max: Number(process.env.DATABASE_POOL_MAX) || 4,
        connectionTimeoutMillis: 10000,
        idleTimeoutMillis: 10000,
        statement_timeout: 30000,
    }),
    // interactive transactions wait for a connection as long as any other query does
    transactionOptions: {
        maxWait: 10000,
    },
})

const prisma = globalForPrisma.prisma ??= createPrismaClient()

export default prisma
