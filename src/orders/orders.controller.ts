
import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Req,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly service: OrdersService) {}

  @Get()
  findMyOrders(@Req() req: any) {
    return this.service.findMyOrders(req.user);
  }

  @Get(':id')
  findOne(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.service.findOne(id, req.user);
  }

  @Post()
  create(@Req() req: any, @Body() body: any) {
    return this.service.create(req.user.id, body);
  }

  @Patch(':id/cancel')
  cancel(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.service.cancel(id, req.user);
  }
}
