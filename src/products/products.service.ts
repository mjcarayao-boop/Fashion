
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class ProductsService {
  constructor(private readonly db: DatabaseService) {}

  async findAll() {
    return this.db.query(`
      SELECT p.*, c.category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ORDER BY p.id DESC
    `);
  }

  async findOne(id: number) {
    const rows: any = await this.db.query(
      `SELECT p.*, c.category_name
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.id = ?`,
      [id],
    );

    if (!rows.length) {
      throw new NotFoundException('Product not found');
    }

    return rows[0];
  }

  async create(body: any) {
    const {
      category_id,
      product_name,
      description,
      price,
      stock,
      status,
      image_url,
    } = body;

    if (!product_name || price === undefined) {
      throw new BadRequestException(
        'Product name and price are required',
      );
    }

    if (
      !Number.isFinite(Number(price)) ||
      Number(price) < 0
    ) {
      throw new BadRequestException('Invalid product price');
    }

    if (image_url && !/^https?:\/\/.+/i.test(image_url)) {
      throw new BadRequestException('Invalid image URL');
    }

    const result: any = await this.db.query(
      `INSERT INTO products
       (category_id, product_name, description, price, stock, status, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        category_id || null,
        product_name,
        description || null,
        price,
        stock ?? 0,
        status || 'active',
        image_url || null,
      ],
    );

    return {
      message: 'Product created successfully',
      id: result.insertId,
    };
  }

  async update(id: number, body: any) {
    await this.findOne(id);

    const allowed = [
      'category_id',
      'product_name',
      'description',
      'price',
      'stock',
      'status',
      'image_url',
    ];

    const fields = allowed.filter(
      (field) => body[field] !== undefined,
    );

    if (!fields.length) {
      throw new BadRequestException('No valid fields provided');
    }

    if (
      body.price !== undefined &&
      (!Number.isFinite(Number(body.price)) ||
        Number(body.price) < 0)
    ) {
      throw new BadRequestException('Invalid product price');
    }

    if (
      body.image_url &&
      !/^https?:\/\/.+/i.test(body.image_url)
    ) {
      throw new BadRequestException('Invalid image URL');
    }

    await this.db.query(
      `UPDATE products SET
       ${fields.map((field) => `${field} = ?`).join(', ')}
       WHERE id = ?`,
      [...fields.map((field) => body[field]), id],
    );

    return {
      message: 'Product updated successfully',
    };
  }

  async remove(id: number) {
    await this.findOne(id);

    await this.db.query(
      'DELETE FROM products WHERE id = ?',
      [id],
    );

    return {
      message: 'Product deleted successfully',
    };
  }
}
