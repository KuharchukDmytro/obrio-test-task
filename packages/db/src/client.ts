import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

import { createConnectionPoolConfig } from "./config/index.js";
import { PrismaClient } from "@prisma/client";

export function createPrismaClient(): InstanceType<typeof PrismaClient> {
  const pool = new Pool(createConnectionPoolConfig());
  const adapter = new PrismaPg(pool);

  return new PrismaClient({ adapter });
}
