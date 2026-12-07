import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreateShipmentDto } from './dto/create-shipment.dto';
import { ColdChainService } from './cold-chain.service';

@ApiTags('cold-chain')
@Controller('cold-chain')
export class ColdChainController {
  constructor(private coldChainService: ColdChainService) {}

  @Post()
  create(@Body() dto: CreateShipmentDto) {
    return this.coldChainService.create(dto);
  }

  @Get()
  findAll() {
    return this.coldChainService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.coldChainService.findOne(id);
  }

  @Patch(':id/decision')
  recordDecision(
    @Param('id') id: string,
    @Body() body: { decision: string; capaRequired: boolean },
  ) {
    return this.coldChainService.recordDecision(id, body.decision, body.capaRequired);
  }

  @Patch(':id/excursion-state')
  updateExcursionState(@Param('id') id: string, @Body('excursionState') state: string) {
    return this.coldChainService.updateExcursionState(id, state);
  }
}
