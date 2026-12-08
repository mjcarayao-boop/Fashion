
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class PaymentsService {
  constructor(private readonly db: DatabaseService) {}

  async findAll(user: any) {
    if (user.role === 'admin') {
      return this.db.query(
        'SELECT * FROM payments ORDER BY id DESC',
      );
    }

    return this.db.query(
      `SELECT p.*
       FROM payments p
       INNER JOIN orders o ON p.order_id = o.id
       WHERE o.user_id = ?
       ORDER BY p.id DESC`,
      [user.id],
    );
  }

  async findOne(id: number, user: any) {
    const rows: any = await this.db.query(
      `SELECT p.*, o.user_id
       FROM payments p
       INNER JOIN orders o ON p.order_id = o.id
       WHERE p.id = ?`,
      [id],
    );

    if (!rows.length) {
      throw new NotFoundException('Payment not found');
    }

    if (user.role !== 'admin' && rows[0].user_id !== user.id) {
      throw new ForbiddenException('Access denied');
    }

    return rows[0];
  }

  async create(user: any, body: any) {
    const { order_id, payment_method, amount, transaction_reference } = body;

    if (!order_id || !payment_method || amount === undefined) {
      throw new BadRequestException(
        'Order ID, payment method, and amount are required',
      );
    }

    const orders: any = await this.db.query(
      'SELECT * FROM orders WHERE id = ?',
      [order_id],
    );

    if (!orders.length) {
      throw new NotFoundException('Order not found');
    }

    const order = orders[0];

    if (user.role !== 'admin' && order.user_id !== user.id) {
      throw new ForbiddenException('Access denied');
    }

    if (order.order_status === 'cancelled') {
      throw new BadRequestException('Cannot pay for a cancelled order');
    }

    if (Number(amount) !== Number(order.total_amount)) {
      throw new BadRequestException('Payment amount does not match order');
    }

    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      throw new BadRequestException('Invalid payment amount');
    }

    const existing: any = await this.db.query(
      `SELECT id FROM payments
       WHERE order_id = ? AND payment_status = 'paid'`,
      [order_id],
    );

    if (existing.length) {
      throw new BadRequestException('Order has already been paid');
    }

    const result: any = await this.db.query(
      `INSERT INTO payments
       (order_id, payment_method, amount,
        payment_status, transaction_reference)
       VALUES (?, ?, ?, 'pending', ?)`,
      [
        order_id,
        payment_method,
        amount,
        transaction_reference || null,
      ],
    );

    return {
      message: 'Payment record created',
      paymentId: result.insertId,
      payment_status: 'pending',
    };
  }

  async updateStatus(id: number, user: any, body: any) {
    if (user.role !== 'admin') {
      throw new ForbiddenException('Only administrators can verify payments');
    }

    const allowed = ['pending', 'paid', 'failed', 'refunded'];

    if (!allowed.includes(body.payment_status)) {
      throw new BadRequestException('Invalid payment status');
    }

    await this.findOne(id, user);

    await this.db.query(
      'UPDATE payments SET payment_status = ? WHERE id = ?',
      [body.payment_status, id],
    );

    return {
      message: 'Payment status updated successfully',
    };
  }
}
