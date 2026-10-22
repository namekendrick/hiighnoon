import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../generated/client/index.js";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });

// One client per process. Next's dev server re-evaluates modules on hot
// reload, so the instance is pinned to `globalThis` outside production.
export const prisma = globalThis.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") globalThis.prisma = prisma;

export * from "../generated/client/index.js";
