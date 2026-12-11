import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import configuration from './config/configuration';
import { PrismaModule } from './prisma/prisma.module';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';

import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { HealthController } from './health/health.controller';

// Service desk
import { TicketsModule } from './tickets/tickets.module';
import { LabelsModule } from './labels/labels.module';
import { RoutingRulesModule } from './routing-rules/routing-rules.module';
import { SlaTargetsModule } from './sla-targets/sla-targets.module';
import { NotificationsModule } from './notifications/notifications.module';

// Patients, sourcing, quotes, prescriptions, orders, QA
import { PatientCasesModule } from './patient-cases/patient-cases.module';
import { RfqsModule } from './rfqs/rfqs.module';
import { QuotesModule } from './quotes/quotes.module';
import { PrescriptionsModule } from './prescriptions/prescriptions.module';
import { OrdersModule } from './orders/orders.module';
import { QaReleasesModule } from './qa-releases/qa-releases.module';
import { DeviationsModule } from './deviations/deviations.module';

// Sales
import { CustomerAccountsModule } from './customer-accounts/customer-accounts.module';
import { DocumentsModule } from './documents/documents.module';

// Supply chain
import { SuppliersModule } from './suppliers/suppliers.module';
import { WarehouseModule } from './warehouse/warehouse.module';
import { ColdChainModule } from './cold-chain/cold-chain.module';

// People & payroll
import { EmployeesModule } from './employees/employees.module';
import { LeaveRequestsModule } from './leave-requests/leave-requests.module';
import { HolidaysModule } from './holidays/holidays.module';

// Admin
import { SettingsModule } from './settings/settings.module';

// Email / Gmail
import { EmailModule } from './email/email.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [configuration] }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    PrismaModule,

    AuthModule,
    UsersModule,

    TicketsModule,
    LabelsModule,
    RoutingRulesModule,
    SlaTargetsModule,
    NotificationsModule,

    PatientCasesModule,
    RfqsModule,
    QuotesModule,
    PrescriptionsModule,
    OrdersModule,
    QaReleasesModule,
    DeviationsModule,

    CustomerAccountsModule,
    DocumentsModule,

    SuppliersModule,
    WarehouseModule,
    ColdChainModule,

    EmployeesModule,
    LeaveRequestsModule,
    HolidaysModule,

    SettingsModule,

    EmailModule,
  ],
  controllers: [HealthController],
  providers: [
    // Order matters: JwtAuthGuard runs first (authenticates), then RolesGuard
    // (authorizes). Both are global so every route is protected by default;
    // use @Public() to opt out and @Roles(...) to restrict further.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_INTERCEPTOR, useClass: TransformInterceptor },
  ],
})
export class AppModule {}
