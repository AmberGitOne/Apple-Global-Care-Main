import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreateDeviationDto } from './dto/create-deviation.dto';
import { DeviationsService } from './deviations.service';

@ApiTags('deviations')
@Controller('deviations')
export class DeviationsController {
  constructor(private deviationsService: DeviationsService) {}

  @Post()
  create(@Body() dto: CreateDeviationDto) {
    return this.deviationsService.create(dto);
  }

  @Get()
  findAll() {
    return this.deviationsService.findAll();
  }

  @Patch(':id/state')
  updateState(@Param('id') id: string, @Body('state') state: string) {
    return this.deviationsService.updateState(id, state);
  }
}
