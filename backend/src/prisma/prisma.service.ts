import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

// Thin wrapper around PrismaClient so it participates in Nest's lifecycle
// (connects on module init, disconnects cleanly on shutdown) and can be
// injected anywhere via PrismaModule (declared @Global()).
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit() {
    await this.$connect();
    this.logger.log('Prisma connected to the database');
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  /** Clears all tables — used only by e2e tests, never in production. */
  async cleanDatabase() {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('cleanDatabase() must never run in production');
    }
    const tableNames: Array<{ tablename: string }> = await this.$queryRawUnsafe(
      `SELECT tablename FROM pg_tables WHERE schemaname='public'`,
    );
    for (const { tablename } of tableNames) {
      if (tablename !== '_prisma_migrations') {
        await this.$executeRawUnsafe(`TRUNCATE TABLE "public"."${tablename}" CASCADE;`);
      }
    }
  }
}
