import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, CustomerAccountStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { Paginated } from '../common/dto/pagination-query.dto';
import { CreateCustomerAccountDto } from './dto/create-customer-account.dto';
import { UpdateCustomerAccountDto } from './dto/update-customer-account.dto';
import { QueryCustomerAccountsDto } from './dto/query-customer-accounts.dto';

function genCode() {
  return `AGC-ACC-${Math.floor(1000 + Math.random() * 8999)}`;
}

const ACCOUNT_INCLUDE = { owner: { select: { id: true, name: true, initials: true } } };

@Injectable()
export class CustomerAccountsService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreateCustomerAccountDto) {
    return this.prisma.customerAccount.create({
      data: { ...dto, code: genCode() },
      include: ACCOUNT_INCLUDE,
    });
  }

  async findAll(query: QueryCustomerAccountsDto): Promise<Paginated<any>> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;

    const where: Prisma.CustomerAccountWhereInput = {
      status: query.status,
      type: query.type,
      country: query.country,
      OR: query.q
        ? [
            { name: { contains: query.q, mode: 'insensitive' } },
            { code: { contains: query.q, mode: 'insensitive' } },
          ]
        : undefined,
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.customerAccount.findMany({
        where,
        include: ACCOUNT_INCLUDE,
        orderBy: { name: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.customerAccount.count({ where }),
    ]);

    return { items, total, page, pageSize };
  }

  async findOne(id: string) {
    const account = await this.prisma.customerAccount.findUnique({
      where: { id },
      include: ACCOUNT_INCLUDE,
    });
    if (!account) throw new NotFoundException(`Customer account ${id} not found`);
    return account;
  }

  async update(id: string, dto: UpdateCustomerAccountDto) {
    await this.findOne(id);
    return this.prisma.customerAccount.update({
      where: { id },
      data: dto,
      include: ACCOUNT_INCLUDE,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.customerAccount.delete({ where: { id } });
    return { success: true };
  }

  /** Dashboard KPI counts for the Customers screen's top row. */
  async kpis() {
    const [activeCount, overLimitCount, renewalDueCount, exposureAgg] =
      await this.prisma.$transaction([
        this.prisma.customerAccount.count({
          where: { status: { not: CustomerAccountStatus.SUSPENDED } },
        }),
        this.prisma.customerAccount.count({
          where: { status: CustomerAccountStatus.OVER_LIMIT },
        }),
        this.prisma.customerAccount.count({
          where: { licenceStatus: 'RENEWAL_DUE' },
        }),
        this.prisma.customerAccount.aggregate({ _sum: { exposure: true } }),
      ]);
    return {
      activeAccounts: activeCount,
      creditExposure: exposureAgg._sum.exposure ?? 0,
      overLimit: overLimitCount,
      licenceRenewalsDue: renewalDueCount,
    };
  }
}
