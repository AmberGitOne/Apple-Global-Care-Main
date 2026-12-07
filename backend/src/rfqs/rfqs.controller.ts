import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreateRfqDto } from './dto/create-rfq.dto';
import { CreateRfqLineDto } from './dto/create-rfq-line.dto';
import { RfqsService } from './rfqs.service';

@ApiTags('rfqs')
@Controller('rfqs')
export class RfqsController {
  constructor(private rfqsService: RfqsService) {}

  @Post()
  create(@Body() dto: CreateRfqDto) {
    return this.rfqsService.create(dto);
  }

  @Get()
  findAll() {
    return this.rfqsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.rfqsService.findOne(id);
  }

  @Post(':id/lines')
  addLine(@Param('id') id: string, @Body() dto: CreateRfqLineDto) {
    return this.rfqsService.addLine(id, dto);
  }

  @Patch(':id/lines/:lineId')
  updateLine(
    @Param('id') id: string,
    @Param('lineId') lineId: string,
    @Body() dto: Partial<CreateRfqLineDto>,
  ) {
    return this.rfqsService.updateLine(id, lineId, dto);
  }

  @Patch(':id/lines/:lineId/select')
  selectLine(@Param('id') id: string, @Param('lineId') lineId: string) {
    return this.rfqsService.selectLine(id, lineId);
  }

  @Post(':id/log')
  addLog(@Param('id') id: string, @Body() body: { text: string; by?: string }) {
    return this.rfqsService.addLog(id, body.text, body.by);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.rfqsService.remove(id);
  }
}
