
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class ProductImagesService {
  constructor(private readonly db: DatabaseService) {}

  async findAll() {
    return this.db.query(`
      SELECT pi.*, p.product_name
      FROM product_images pi
      INNER JOIN products p ON pi.product_id = p.id
      ORDER BY pi.id DESC
    `);
  }

  async findOne(id: number) {
    const rows: any = await this.db.query(
      'SELECT * FROM product_images WHERE id = ?',
      [id],
    );

    if (!rows.length) {
      throw new NotFoundException('Product image not found');
    }

    return rows[0];
  }

  async create(body: any) {
    const { product_id, image_url, is_primary } = body;

    if (!product_id || !image_url) {
      throw new BadRequestException(
        'Product ID and image URL are required',
      );
    }

    const result: any = await this.db.query(
      `INSERT INTO product_images
       (product_id, image_url, is_primary)
       VALUES (?, ?, ?)`,
      [product_id, image_url, is_primary ?? false],
    );

    return {
      message: 'Product image created successfully',
      id: result.insertId,
    };
  }

  async update(id: number, body: any) {
    await this.findOne(id);

    const allowed = ['image_url', 'is_primary'];
    const fields = allowed.filter(
      (field) => body[field] !== undefined,
    );

    if (!fields.length) {
      throw new BadRequestException('No valid fields provided');
    }

    await this.db.query(
      `UPDATE product_images SET
       ${fields.map((field) => `${field} = ?`).join(', ')}
       WHERE id = ?`,
      [...fields.map((field) => body[field]), id],
    );

    return {
      message: 'Product image updated successfully',
    };
  }

  async remove(id: number) {
    await this.findOne(id);

    await this.db.query(
      'DELETE FROM product_images WHERE id = ?',
      [id],
    );

    return {
      message: 'Product image deleted successfully',
    };
  }
}
