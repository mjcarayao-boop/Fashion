
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class OrdersService {
  constructor(private readonly db: DatabaseService) {}

  async findMyOrders(user: any) {
    if (user.role === 'admin') {
      return this.db.query(
        `SELECT o.*, u.full_name, u.email
         FROM orders o
         INNER JOIN users u ON o.user_id = u.id
         ORDER BY o.id DESC`,
      );
    }

    return this.db.query(
      'SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC',
      [user.id],
    );
  }

  async findOne(id: number, user: any) {
    const orders: any = await this.db.query(
      'SELECT * FROM orders WHERE id = ?',
      [id],
    );

    if (!orders.length) {
      throw new NotFoundException('Order not found');
    }

    const order = orders[0];

    if (user.role !== 'admin' && order.user_id !== user.id) {
      throw new ForbiddenException('Access denied');
    }

    const items = await this.db.query(
      `SELECT oi.*, p.product_name, ps.size
       FROM order_items oi
       INNER JOIN products p ON oi.product_id = p.id
       LEFT JOIN product_sizes ps ON oi.size_id = ps.id
       WHERE oi.order_id = ?`,
      [id],
    );

    return { ...order, items };
  }

  async create(userId: number, body: any) {
    const { shipping_address, items } = body;

    if (
      !shipping_address ||
      !Array.isArray(items) ||
      !items.length
    ) {
      throw new BadRequestException(
        'Shipping address and order items are required',
      );
    }

    const connection = await this.db.getPool().getConnection();

    try {
      await connection.beginTransaction();

      let total = 0;
      const orderItems: any[] = [];

      for (const item of items) {
        const quantity = Number(item.quantity);

        if (!Number.isInteger(quantity) || quantity < 1) {
          throw new BadRequestException('Invalid item quantity');
        }

        const [rows]: any = await connection.execute(
          `SELECT p.id, p.price, p.stock, ps.stock AS size_stock,
                  ps.product_id AS size_product_id
           FROM products p
           LEFT JOIN product_sizes ps ON ps.id = ?
           WHERE p.id = ? AND p.status = 'active'`,
          [item.size_id ?? null, item.product_id],
        );

        if (!rows.length) {
          throw new NotFoundException('Product not found');
        }

        const product = rows[0];

        if (
          item.size_id &&
          Number(product.size_product_id) !== Number(item.product_id)
        ) {
          throw new BadRequestException('Invalid product size');
        }

        const available = item.size_id
          ? product.size_stock
          : product.stock;

        if (available < quantity) {
          throw new BadRequestException('Insufficient stock');
        }

        const price = Number(product.price);
        total += price * quantity;

        orderItems.push({
          product_id: item.product_id,
          size_id: item.size_id ?? null,
          quantity,
          price,
        });
      }

      const [orderResult]: any = await connection.execute(
        `INSERT INTO orders
         (user_id, total_amount, shipping_address)
         VALUES (?, ?, ?)`,
        [userId, total, shipping_address],
      );

      const orderId = orderResult.insertId;

      for (const item of orderItems) {
        await connection.execute(
          `INSERT INTO order_items
           (order_id, product_id, size_id, quantity, price)
           VALUES (?, ?, ?, ?, ?)`,
          [
            orderId,
            item.product_id,
            item.size_id,
            item.quantity,
            item.price,
          ],
        );

        const stockColumn = item.size_id ? 'product_sizes' : 'products';
        const stockId = item.size_id
          ? item.size_id
          : item.product_id;

        await connection.execute(
          `UPDATE ${stockColumn}
           SET stock = stock - ?
           WHERE id = ?`,
          [item.quantity, stockId],
        );
      }

      await connection.execute(
        `INSERT INTO shipping (order_id)
         VALUES (?)`,
        [orderId],
      );

      await connection.execute(
        'DELETE FROM cart_items WHERE cart_id = (SELECT id FROM cart WHERE user_id = ?)',
        [userId],
      );

      await connection.commit();

      return {
        message: 'Order created successfully',
        orderId,
        total_amount: total,
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async cancel(id: number, user: any) {
    const order: any = await this.db.query(
      'SELECT * FROM orders WHERE id = ?',
      [id],
    );

    if (!order.length) {
      throw new NotFoundException('Order not found');
    }

    if (user.role !== 'admin' && order[0].user_id !== user.id) {
      throw new ForbiddenException('Access denied');
    }

    if (order[0].order_status !== 'pending') {
      throw new BadRequestException(
        'Only pending orders can be cancelled',
      );
    }

    await this.db.query(
      `UPDATE orders SET order_status = 'cancelled'
       WHERE id = ?`,
      [id],
    );

    return { message: 'Order cancelled successfully' };
  }
}
