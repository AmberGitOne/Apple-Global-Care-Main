import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { Paginated } from '../common/dto/pagination-query.dto';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';
import { QuerySuppliersDto } from './dto/query-suppliers.dto';
import { CreateCertificateDto } from './dto/create-certificate.dto';

function genCode() {
  return `AGC-SUP-${Math.floor(100 + Math.random() * 899)}`;
}

const SUPPLIER_INCLUDE = { certificates: true };

@Injectable()
export class SuppliersService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreateSupplierDto) {
    return this.prisma.supplier.create({
      data: { ...dto, code: genCode() },
      include: SUPPLIER_INCLUDE,
    });
  }

  async findAll(query: QuerySuppliersDto): Promise<Paginated<any>> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;

    const where: Prisma.SupplierWhereInput = {
      status: query.status,
      category: query.category,
      country: query.country,
      OR: query.q
        ? [
            { name: { contains: query.q, mode: 'insensitive' } },
            { code: { contains: query.q, mode: 'insensitive' } },
          ]
        : undefined,
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.supplier.findMany({
        where,
        include: SUPPLIER_INCLUDE,
        orderBy: { name: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.supplier.count({ where }),
    ]);

    return { items, total, page, pageSize };
  }

  async findOne(id: string) {
    const supplier = await this.prisma.supplier.findUnique({
      where: { id },
      include: SUPPLIER_INCLUDE,
    });
    if (!supplier) throw new NotFoundException(`Supplier ${id} not found`);
    return supplier;
  }

  async update(id: string, dto: UpdateSupplierDto) {
    await this.findOne(id);
    return this.prisma.supplier.update({ where: { id }, data: dto, include: SUPPLIER_INCLUDE });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.supplier.delete({ where: { id } });
    return { success: true };
  }

  async addCertificate(supplierId: string, dto: CreateCertificateDto) {
    await this.findOne(supplierId);
    await this.prisma.supplierCertificate.create({ data: { ...dto, supplierId } });
    return this.findOne(supplierId);
  }

  async removeCertificate(supplierId: string, certId: string) {
    await this.findOne(supplierId);
    await this.prisma.supplierCertificate.delete({ where: { id: certId } });
    return this.findOne(supplierId);
  }
}
