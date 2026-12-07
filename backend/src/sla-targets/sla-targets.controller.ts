import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { UpsertSlaTargetDto } from './dto/upsert-sla-target.dto';
import { SlaTargetsService } from './sla-targets.service';

@ApiTags('sla-targets')
@Controller('sla-targets')
export class SlaTargetsController {
  constructor(private slaTargetsService: SlaTargetsService) {}

  @Get()
  findAll() {
    return this.slaTargetsService.findAll();
  }

  @Roles(Role.ADMIN, Role.DSUPPORT)
  @Put()
  upsert(@Body() dto: UpsertSlaTargetDto) {
    return this.slaTargetsService.upsert(dto);
  }
}
