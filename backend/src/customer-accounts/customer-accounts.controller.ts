import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreateCustomerAccountDto } from './dto/create-customer-account.dto';
import { UpdateCustomerAccountDto } from './dto/update-customer-account.dto';
import { QueryCustomerAccountsDto } from './dto/query-customer-accounts.dto';
import { CustomerAccountsService } from './customer-accounts.service';

@ApiTags('customer-accounts')
@Controller('customer-accounts')
export class CustomerAccountsController {
  constructor(private customerAccountsService: CustomerAccountsService) {}

  @Post()
  create(@Body() dto: CreateCustomerAccountDto) {
    return this.customerAccountsService.create(dto);
  }

  @Get('kpis')
  kpis() {
    return this.customerAccountsService.kpis();
  }

  @Get()
  findAll(@Query() query: QueryCustomerAccountsDto) {
    return this.customerAccountsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.customerAccountsService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateCustomerAccountDto) {
    return this.customerAccountsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.customerAccountsService.remove(id);
  }
}
