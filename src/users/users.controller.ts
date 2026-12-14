
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';

import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminGuard } from '../admin/admin.guard';

@Controller('users')
@UseGuards(JwtAuthGuard, AdminGuard)
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
  ) {}

  // GET ALL USERS
  @Get()
  async getAll() {
    return this.usersService.getAll();
  }

  // GET USER BY ID
  @Get(':id')
  async getOne(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.usersService.findById(id);
  }

  // CREATE CUSTOMER
  @Post()
  async create(
    @Body()
    body: {
      full_name: string;
      email: string;
      password: string;
    },
  ) {
    return this.usersService.createUser(
      body.full_name,
      body.email,
      body.password,
    );
  }

  // UPDATE USER
  @Put(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body()
    body: {
      full_name?: string;
      email?: string;
      password?: string;
      phone?: string;
      address?: string;
    },
  ) {
    return this.usersService.updateUser(id, body);
  }

  // DELETE USER
  @Delete(':id')
  async remove(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.usersService.deleteUser(id);
  }
}
