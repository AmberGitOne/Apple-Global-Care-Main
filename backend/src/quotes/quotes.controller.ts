import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { QuoteStatus } from '@prisma/client';
import { CreateQuoteDto } from './dto/create-quote.dto';
import { CreateQuoteOptionDto } from './dto/create-quote-option.dto';
import { QuotesService } from './quotes.service';

@ApiTags('quotes')
@Controller('quotes')
export class QuotesController {
  constructor(private quotesService: QuotesService) {}

  @Post()
  create(@Body() dto: CreateQuoteDto) {
    return this.quotesService.create(dto);
  }

  @Get()
  findAll() {
    return this.quotesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.quotesService.findOne(id);
  }

  @Post(':id/options')
  addOption(@Param('id') id: string, @Body() dto: CreateQuoteOptionDto) {
    return this.quotesService.addOption(id, dto);
  }

  @Patch(':id/options/:optionId')
  updateOption(
    @Param('id') id: string,
    @Param('optionId') optionId: string,
    @Body() dto: Partial<CreateQuoteOptionDto>,
  ) {
    return this.quotesService.updateOption(id, optionId, dto);
  }

  @Patch(':id/status')
  setStatus(@Param('id') id: string, @Body('status') status: QuoteStatus) {
    return this.quotesService.setStatus(id, status);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.quotesService.remove(id);
  }
}
