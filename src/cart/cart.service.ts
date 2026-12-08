
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class CartService {
  constructor(private readonly db: DatabaseService) {}

  private async getCartId(userId: number) {
    let carts: any = await this.db.query(
      'SELECT id FROM cart WHERE user_id = ?',
      [userId],
    );

    if (!carts.length) {
      const result: any = await this.db.query(
        'INSERT INTO cart (user_id) VALUES (?)',
        [userId],
      );

      return result.insertId;
    }

    return carts[0].id;
  }

  async findMyCart(userId: number) {
    const cartId = await this.getCartId(userId);

    const items: any = await this.db.query(
      `SELECT ci.*, p.product_name, p.price,
              ps.size, pi.image_url
       FROM cart_items ci
       INNER JOIN products p ON ci.product_id = p.id
       LEFT JOIN product_sizes ps ON ci.size_id = ps.id
       LEFT JOIN product_images pi
         ON pi.product_id = p.id AND pi.is_primary = 1
       WHERE ci.cart_id = ?`,
      [cartId],
    );

    return {
      cart_id: cartId,
      items,
    };
  }

  async addItem(userId: number, body: any) {
    const { product_id, size_id, quantity } = body;
    const qty = Number(quantity ?? 1);

    if (!product_id || !Number.isInteger(qty) || qty < 1) {
      throw new BadRequestException('Invalid product or quantity');
    }

    const products: any = await this.db.query(
      'SELECT id, stock FROM products WHERE id = ? AND status = ?',
      [product_id, 'active'],
    );

    if (!products.length) {
      throw new NotFoundException('Active product not found');
    }

    if (size_id) {
      const sizes: any = await this.db.query(
        'SELECT id, product_id, stock FROM product_sizes WHERE id = ?',
        [size_id],
      );

      if (!sizes.length || sizes[0].product_id !== Number(product_id)) {
        throw new BadRequestException('Invalid product size');
      }

      if (sizes[0].stock < qty) {
        throw new BadRequestException('Insufficient size stock');
      }
    } else if (products[0].stock < qty) {
      throw new BadRequestException('Insufficient product stock');
    }

    const cartId = await this.getCartId(userId);

    const existing: any = await this.db.query(
      `SELECT id, quantity FROM cart_items
       WHERE cart_id = ? AND product_id = ?
       AND size_id <=> ?`,
      [cartId, product_id, size_id ?? null],
    );

    if (existing.length) {
      const newQuantity = existing[0].quantity + qty;

      await this.db.query(
        'UPDATE cart_items SET quantity = ? WHERE id = ?',
        [newQuantity, existing[0].id],
      );

      return { message: 'Cart quantity updated' };
    }

    const result: any = await this.db.query(
      `INSERT INTO cart_items
       (cart_id, product_id, size_id, quantity)
       VALUES (?, ?, ?, ?)`,
      [cartId, product_id, size_id ?? null, qty],
    );

    return {
      message: 'Product added to cart',
      id: result.insertId,
    };
  }

  async updateItem(userId: number, id: number, body: any) {
    const quantity = Number(body.quantity);

    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new BadRequestException('Quantity must be at least 1');
    }

    const cartId = await this.getCartId(userId);

    const items: any = await this.db.query(
      'SELECT id FROM cart_items WHERE id = ? AND cart_id = ?',
      [id, cartId],
    );

    if (!items.length) {
      throw new NotFoundException('Cart item not found');
    }

    await this.db.query(
      'UPDATE cart_items SET quantity = ? WHERE id = ?',
      [quantity, id],
    );

    return { message: 'Cart item updated successfully' };
  }

  async removeItem(userId: number, id: number) {
    const cartId = await this.getCartId(userId);

    const result: any = await this.db.query(
      'DELETE FROM cart_items WHERE id = ? AND cart_id = ?',
      [id, cartId],
    );

    if (!result.affectedRows) {
      throw new NotFoundException('Cart item not found');
    }

    return { message: 'Cart item removed successfully' };
  }

  async clearCart(userId: number) {
    const cartId = await this.getCartId(userId);

    await this.db.query(
      'DELETE FROM cart_items WHERE cart_id = ?',
      [cartId],
    );

    return { message: 'Cart cleared successfully' };
  }
}
