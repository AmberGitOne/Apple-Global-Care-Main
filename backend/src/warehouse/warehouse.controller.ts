import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { WarehouseStatus } from '@prisma/client';
import { CreateWarehouseItemDto } from './dto/create-warehouse-item.dto';
import { WarehouseService } from './warehouse.service';

@ApiTags('warehouse')
@Controller('warehouse')
export class WarehouseController {
  constructor(private warehouseService: WarehouseService) {}

  @Post()
  create(@Body() dto: CreateWarehouseItemDto) {
    return this.warehouseService.create(dto);
  }

  @Get()
  findAll(@Query('status') status?: WarehouseStatus) {
    return this.warehouseService.findAll(status);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.warehouseService.findOne(id);
  }

  @Patch(':id/advance')
  advance(@Param('id') id: string) {
    return this.warehouseService.advance(id);
  }

  @Patch(':id/hold')
  hold(@Param('id') id: string) {
    return this.warehouseService.hold(id);
  }

  @Patch(':id/photographed')
  markPhotographed(@Param('id') id: string) {
    return this.warehouseService.markPhotographed(id);
  }
}
