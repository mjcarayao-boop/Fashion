
import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async register(username: string, password: string) {
    if (!username?.trim() || !password) {
      throw new BadRequestException(
        'Please complete all required fields.',
      );
    }

    const cleanUsername = username.trim();

    if (cleanUsername.length < 3) {
      throw new BadRequestException(
        'Username must contain at least 3 characters.',
      );
    }

    if (cleanUsername.length > 100) {
      throw new BadRequestException(
        'Username must not exceed 100 characters.',
      );
    }

    if (password.length < 6) {
      throw new BadRequestException(
        'Password must contain at least 6 characters.',
      );
    }

    const existingUser =
      await this.usersService.findByUsername(cleanUsername);

    if (existingUser) {
      throw new ConflictException(
        'Username is already registered.',
      );
    }

    const newUser = await this.usersService.createUser(
      cleanUsername,
      password,
      'customer',
    );

    return {
      message: 'Account registered successfully.',
      user: newUser,
    };
  }

  async validateUser(username: string, password: string) {
    const user = await this.usersService.findByUsername(username);

    if (!user) {
      throw new UnauthorizedException(
        'Invalid username or password.',
      );
    }

    const passwordMatch = await bcrypt.compare(
      password,
      user.password,
    );

    if (!passwordMatch) {
      throw new UnauthorizedException(
        'Invalid username or password.',
      );
    }

    return {
      id: user.id,
      username: user.username,
      role: user.role,
    };
  }

  async login(username: string, password: string) {
    if (!username?.trim() || !password) {
      throw new BadRequestException(
        'Username and password are required.',
      );
    }

    const user = await this.validateUser(
      username.trim(),
      password,
    );

    const payload = {
      sub: user.id,
      username: user.username,
      role: user.role,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      message: 'Login successful.',
      access_token: accessToken,
      user,
    };
  }
}
