import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';

import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  getUsers(@Query('id') id?: string) {
    if (id !== undefined && id !== null) {
      this.validateId(id);
      return this.usersService.findOne(id);
    }
    return this.usersService.findAll();
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  createUser(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Put(':id')
  updateUser(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    this.validateId(id);
    return this.usersService.update(id, updateUserDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  deleteUser(@Param('id') id: string) {
    this.validateId(id);
    this.usersService.delete(id);
    return { message: 'Usuario eliminado correctamente' };
  }

  private validateId(id: string): void {
    const trimmed = id?.trim();
    if (!trimmed || trimmed.length === 0) {
      throw new BadRequestException('El id no puede estar vacío');
    }
  }
}
