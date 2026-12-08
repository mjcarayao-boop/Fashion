
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Req,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { CartService } from './cart.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
  constructor(private readonly service: CartService) {}

  @Get()
  findMyCart(@Req() req: any) {
    return this.service.findMyCart(req.user.id);
  }

  @Post('items')
  addItem(@Req() req: any, @Body() body: any) {
    return this.service.addItem(req.user.id, body);
  }

  @Patch('items/:id')
  updateItem(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: any,
  ) {
    return this.service.updateItem(req.user.id, id, body);
  }

  @Delete('items/:id')
  removeItem(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.service.removeItem(req.user.id, id);
  }

  @Delete()
  clearCart(@Req() req: any) {
    return this.service.clearCart(req.user.id);
  }
}
