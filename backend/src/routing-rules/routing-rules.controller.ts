import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { CreateRoutingRuleDto } from './dto/create-routing-rule.dto';
import { UpdateRoutingRuleDto } from './dto/update-routing-rule.dto';
import { RoutingRulesService } from './routing-rules.service';

@ApiTags('routing-rules')
@Roles(Role.ADMIN, Role.DSUPPORT, Role.DMKT)
@Controller('routing-rules')
export class RoutingRulesController {
  constructor(private routingRulesService: RoutingRulesService) {}

  @Post()
  create(@Body() dto: CreateRoutingRuleDto) {
    return this.routingRulesService.create(dto);
  }

  @Get()
  findAll() {
    return this.routingRulesService.findAll();
  }

  @Patch(':id/up')
  moveUp(@Param('id') id: string) {
    return this.routingRulesService.moveUp(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateRoutingRuleDto) {
    return this.routingRulesService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.routingRulesService.remove(id);
  }
}
