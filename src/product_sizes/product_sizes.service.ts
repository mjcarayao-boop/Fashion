
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class ProductSizesService {
  constructor(private readonly db: DatabaseService) {}

  async findAll() {
    return this.db.query(`
      SELECT ps.*, p.product_name
      FROM product_sizes ps
      INNER JOIN products p ON ps.product_id = p.id
      ORDER BY ps.id DESC
    `);
  }

  async findOne(id: number) {
    const rows: any = await this.db.query(
      'SELECT * FROM product_sizes WHERE id = ?',
      [id],
    );

    if (!rows.length) {
      throw new NotFoundException('Product size not found');
    }

    return rows[0];
  }

  async create(body: any) {
    const { product_id, size, stock } = body;

    if (!product_id || !size) {
      throw new BadRequestException(
        'Product ID and size are required',
      );
    }

    const product: any = await this.db.query(
      'SELECT id FROM products WHERE id = ?',
      [product_id],
    );

    if (!product.length) {
      throw new NotFoundException('Product not found');
    }

    const result: any = await this.db.query(
      `INSERT INTO product_sizes (product_id, size, stock)
       VALUES (?, ?, ?)`,
      [product_id, size, stock ?? 0],
    );

    return {
      message: 'Product size created successfully',
      id: result.insertId,
    };
  }

  async update(id: number, body: any) {
    await this.findOne(id);

    const allowed = ['size', 'stock'];
    const fields = allowed.filter(
      (field) => body[field] !== undefined,
    );

    if (!fields.length) {
      throw new BadRequestException('No valid fields provided');
    }

    await this.db.query(
      `UPDATE product_sizes SET
       ${fields.map((field) => `${field} = ?`).join(', ')}
       WHERE id = ?`,
      [...fields.map((field) => body[field]), id],
    );

    return {
      message: 'Product size updated successfully',
    };
  }

  async remove(id: number) {
    await this.findOne(id);

    await this.db.query(
      'DELETE FROM product_sizes WHERE id = ?',
      [id],
    );

    return {
      message: 'Product size deleted successfully',
    };
  }
}
