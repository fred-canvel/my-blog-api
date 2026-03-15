import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { Profile } from './entities/profile.entity';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    @InjectRepository(Profile)
    private readonly profilesRepository: Repository<Profile>,
  ) { }

  findAll(): Promise<User[]> {
    return this.usersRepository.find();
  }

  async findOne(id: string): Promise<User> {
    const user = await this.usersRepository.findOneBy({ id });
    if (!user) {
      throw new NotFoundException(`Usuario con id "${id}" no encontrado`);
    }
    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    if (!email) return null;
    return this.usersRepository.findOneBy({ email: email.toLowerCase() });
  }

  async create(dto: CreateUserDto): Promise<User> {
    const existing = await this.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException(
        `Ya existe un usuario con el email "${dto.email}"`,
      );
    }

    const profile = this.profilesRepository.create({
      firstName: dto.profile.firstName,
      lastName: dto.profile.lastName,
      avatarUrl: dto.profile.avatarUrl ?? null,
    });

    const user = this.usersRepository.create({
      email: dto.email.toLowerCase(),
      password: dto.password, // ⚠️ hashear antes de guardar (bcrypt) en auth
      profile,
    });

    return this.usersRepository.save(user);
  }

  async update(id: string, dto: UpdateUserDto): Promise<User> {
    const user = await this.findOne(id);

    if (dto.email !== undefined) {
      const existing = await this.findByEmail(dto.email);
      if (existing && existing.id !== id) {
        throw new ConflictException(
          `Ya existe un usuario con el email "${dto.email}"`,
        );
      }
      user.email = dto.email.toLowerCase();
    }

    if (dto.password !== undefined) {
      user.password = dto.password; // ⚠️ hashear antes de guardar (bcrypt) en auth
    }

    // Actualizar campos del perfil si se enviaron
    if (dto.profile?.firstName !== undefined) user.profile.firstName = dto.profile.firstName;
    if (dto.profile?.lastName !== undefined) user.profile.lastName = dto.profile.lastName;
    if (dto.profile?.avatarUrl !== undefined) user.profile.avatarUrl = dto.profile.avatarUrl;

    return this.usersRepository.save(user);
  }

  async delete(id: string): Promise<void> {
    const user = await this.findOne(id);
    await this.usersRepository.remove(user);
  }
}
