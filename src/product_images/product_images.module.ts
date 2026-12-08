
import { Module } from '@nestjs/common';
import { ProductImagesController } from './product_images.controller';
import { ProductImagesService } from './product_images.service';
import { DatabaseModule } from '../database/database.module';

@Module({
  imports: [DatabaseModule],
  controllers: [ProductImagesController],
  providers: [ProductImagesService],
  exports: [ProductImagesService],
})
export class ProductImagesModule {}
