
import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { RowDataPacket, OkPacket } from 'mysql2';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class UsersService {
  constructor(private db: DatabaseService) {}

  private pool = () => this.db.getPool();

  async createUser(
    username: string,
    password: string,
    role = 'customer',
  ) {
    const cleanUsername = username.trim();

    const hashed = await bcrypt.hash(password, 10);

    const [result] = await this.pool().execute<OkPacket>(
      `INSERT INTO users (full_name, username, password, role)
       VALUES (?, ?, ?, ?)`,
      [cleanUsername, cleanUsername, hashed, role],
    );

    return {
      id: result.insertId,
      username: cleanUsername,
      role,
    };
  }

  async findByUsername(username: string) {
    const [rows] = await this.pool().execute<RowDataPacket[]>(
      `SELECT id, full_name, username, password,
              email, phone, address, role, created_at
       FROM users
       WHERE username = ?`,
      [username.trim()],
    );

    return rows[0];
  }

  async findById(id: number) {
    const [rows] = await this.pool().execute<RowDataPacket[]>(
      `SELECT id, full_name, username, email,
              phone, address, role, created_at
       FROM users
       WHERE id = ?`,
      [id],
    );

    return rows[0];
  }

  async getAll() {
    const [rows] = await this.pool().execute<RowDataPacket[]>(
      `SELECT id, full_name, username, email,
              phone, address, role, created_at
       FROM users
       ORDER BY id DESC`,
    );

    return rows;
  }

  async updateUser(
    id: number,
    partial: {
      username?: string;
      password?: string;
      role?: string;
    },
  ) {
    const fields: string[] = [];
    const values: any[] = [];

    if (partial.username !== undefined) {
      const cleanUsername = partial.username.trim();

      fields.push('username = ?');
      values.push(cleanUsername);

      fields.push('full_name = ?');
      values.push(cleanUsername);
    }

    if (partial.password) {
      const hashed = await bcrypt.hash(partial.password, 10);
      fields.push('password = ?');
      values.push(hashed);
    }

    if (partial.role) {
      if (!['customer', 'admin'].includes(partial.role)) {
        throw new Error('Invalid account role.');
      }

      fields.push('role = ?');
      values.push(partial.role);
    }

    if (fields.length === 0) {
      return this.findById(id);
    }

    values.push(id);

    await this.pool().execute(
      `UPDATE users SET ${fields.join(', ')} WHERE id = ?`,
      values,
    );

    return this.findById(id);
  }

  async deleteUser(id: number) {
    const [result] = await this.pool().execute<OkPacket>(
      'DELETE FROM users WHERE id = ?',
      [id],
    );

    return result.affectedRows > 0;
  }
}
