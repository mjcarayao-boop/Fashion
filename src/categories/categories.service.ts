
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class CategoriesService {
  constructor(private readonly db: DatabaseService) {}

  async findAll() {
    return this.db.query(
      'SELECT * FROM categories ORDER BY id DESC',
    );
  }

  async findOne(id: number) {
    const rows: any = await this.db.query(
      'SELECT * FROM categories WHERE id = ?',
      [id],
    );

    if (!rows.length) {
      throw new NotFoundException('Category not found');
    }

    return rows[0];
  }

  async create(body: any) {
    const { category_name, description } = body;

    if (!category_name) {
      throw new BadRequestException('Category name is required');
    }

    const result: any = await this.db.query(
      `INSERT INTO categories
       (category_name, description)
       VALUES (?, ?)`,
      [category_name, description || null],
    );

    return {
      message: 'Category created successfully',
      id: result.insertId,
    };
  }

  async update(id: number, body: any) {
    await this.findOne(id);

    const allowed = ['category_name', 'description'];

    const fields = allowed.filter(
      (field) => body[field] !== undefined,
    );

    if (!fields.length) {
      throw new BadRequestException('No valid fields provided');
    }

    const values = fields.map((field) => body[field]);

    await this.db.query(
      `UPDATE categories SET
       ${fields.map((field) => `${field} = ?`).join(', ')}
       WHERE id = ?`,
      [...values, id],
    );

    return {
      message: 'Category updated successfully',
    };
  }

  async remove(id: number) {
    await this.findOne(id);

    await this.db.query(
      'DELETE FROM categories WHERE id = ?',
      [id],
    );

    return {
      message: 'Category deleted successfully',
    };
  }
}
