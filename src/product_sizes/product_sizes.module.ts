
import { Module } from '@nestjs/common';
import { ProductSizesController } from './product_sizes.controller';
import { ProductSizesService } from './product_sizes.service';
import { DatabaseModule } from '../database/database.module';

@Module({
  imports: [DatabaseModule],
  controllers: [ProductSizesController],
  providers: [ProductSizesService],
  exports: [ProductSizesService],
})
export class ProductSizesModule {}
