import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreateLabelDto } from './dto/create-label.dto';
import { LabelsService } from './labels.service';

@ApiTags('labels')
@Controller('labels')
export class LabelsController {
  constructor(private labelsService: LabelsService) {}

  @Post()
  create(@Body() dto: CreateLabelDto) {
    return this.labelsService.create(dto);
  }

  @Get()
  findAll() {
    return this.labelsService.findAll();
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.labelsService.remove(id);
  }
}
