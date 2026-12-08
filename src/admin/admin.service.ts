
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class AdminService {
  constructor(private readonly db: DatabaseService) {}

  async dashboard() {
    const [users, products, orders, payments] = await Promise.all([
      this.db.query('SELECT COUNT(*) AS total FROM users'),
      this.db.query('SELECT COUNT(*) AS total FROM products'),
      this.db.query('SELECT COUNT(*) AS total FROM orders'),
      this.db.query(
        "SELECT COUNT(*) AS total FROM payments WHERE payment_status = 'paid'",
      ),
    ]);

    return {
      total_users: (users as any)[0].total,
      total_products: (products as any)[0].total,
      total_orders: (orders as any)[0].total,
      successful_payments: (payments as any)[0].total,
    };
  }

  async users() {
    return this.db.query(
      `SELECT id, full_name, email, phone,
              address, role, created_at
       FROM users ORDER BY id DESC`,
    );
  }

  async products() {
    return this.db.query(
      `SELECT p.*, c.category_name
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       ORDER BY p.id DESC`,
    );
  }

  async orders() {
    return this.db.query(
      `SELECT o.*, u.full_name, u.email
       FROM orders o
       INNER JOIN users u ON o.user_id = u.id
       ORDER BY o.id DESC`,
    );
  }

  async payments() {
    return this.db.query(
      `SELECT p.*, o.user_id
       FROM payments p
       INNER JOIN orders o ON p.order_id = o.id
       ORDER BY p.id DESC`,
    );
  }

  async updateOrderStatus(id: number, body: any) {
    const allowed = [
      'pending',
      'confirmed',
      'processing',
      'shipped',
      'delivered',
      'cancelled',
    ];

    if (!allowed.includes(body.order_status)) {
      throw new BadRequestException('Invalid order status');
    }

    const orders: any = await this.db.query(
      'SELECT id FROM orders WHERE id = ?',
      [id],
    );

    if (!orders.length) {
      throw new NotFoundException('Order not found');
    }

    await this.db.query(
      'UPDATE orders SET order_status = ? WHERE id = ?',
      [body.order_status, id],
    );

    return {
      message: 'Order status updated successfully',
    };
  }
}
