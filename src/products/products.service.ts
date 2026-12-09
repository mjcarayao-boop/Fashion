
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class ProductsService {
  constructor(private readonly db: DatabaseService) {}

  private readonly allowedSubcategories = [
    'Tops',
    'Bottoms',
    'Dresses',
    'Shoes',
    'Accessories',
  ];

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
      subcategory,
      product_name,
      description,
      price,
      stock,
      status,
    } = body;

    if (!product_name || price === undefined) {
      throw new BadRequestException(
        'Product name and price are required',
      );
    }

    if (
      !this.allowedSubcategories.includes(subcategory)
    ) {
      throw new BadRequestException(
        'Invalid clothing category',
      );
    }

    if (
      !Number.isFinite(Number(price)) ||
      Number(price) < 0
    ) {
      throw new BadRequestException('Invalid product price');
    }

    const result: any = await this.db.query(
      `INSERT INTO products
       (category_id, subcategory, product_name, description, price, stock, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        category_id || null,
        subcategory,
        product_name,
        description || null,
        price,
        stock ?? 0,
        status || 'active',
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
      'subcategory',
      'product_name',
      'description',
      'price',
      'stock',
      'status',
    ];

    const fields = allowed.filter(
      (field) => body[field] !== undefined,
    );

    if (!fields.length) {
      throw new BadRequestException(
        'No valid fields provided',
      );
    }

    if (
      body.subcategory !== undefined &&
      !this.allowedSubcategories.includes(body.subcategory)
    ) {
      throw new BadRequestException(
        'Invalid clothing category',
      );
    }

    if (
      body.price !== undefined &&
      (
        !Number.isFinite(Number(body.price)) ||
        Number(body.price) < 0
      )
    ) {
      throw new BadRequestException('Invalid product price');
    }

    const values = fields.map((field) => body[field]);

    await this.db.query(
      `UPDATE products SET
       ${fields.map((field) => `${field} = ?`).join(', ')}
       WHERE id = ?`,
      [...values, id],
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
