import { Injectable, NotFoundException } from '@nestjs/common';
import { Department } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';

function genCode() {
  return `AGC-${Math.floor(1000 + Math.random() * 8999)}`;
}

@Injectable()
export class EmployeesService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreateEmployeeDto) {
    return this.prisma.employee.create({ data: { ...dto, employeeCode: genCode() } });
  }

  findAll(department?: Department) {
    return this.prisma.employee.findMany({ where: { department }, orderBy: { name: 'asc' } });
  }

  async findOne(id: string) {
    const employee = await this.prisma.employee.findUnique({
      where: { id },
      include: { leaveRequests: true },
    });
    if (!employee) throw new NotFoundException(`Employee ${id} not found`);
    return employee;
  }

  async update(id: string, dto: UpdateEmployeeDto) {
    await this.findOne(id);
    return this.prisma.employee.update({ where: { id }, data: dto });
  }

  /** Dashboard KPI counts: on payroll, on probation, missing documents. */
  async kpis() {
    const [onPayroll, onProbation, missingDocs] = await this.prisma.$transaction([
      this.prisma.employee.count({ where: { status: 'CONFIRMED' } }),
      this.prisma.employee.count({ where: { status: 'PROBATION' } }),
      this.prisma.employee.count({ where: { docsComplete: false } }),
    ]);
    return { onPayroll, onProbation, missingDocs };
  }
}
