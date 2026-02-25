import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

export interface User {
  id: string;
  name: string;
  email: string;
}

@Injectable()
export class UsersService {
  private users: User[] = [
    {
      id: '1',
      name: 'Mariana Lopez',
      email: 'mariana.lopez@example.com',
    },
    {
      id: '2',
      name: 'Juan Perez',
      email: 'juan.perez@example.com',
    },
    {
      id: '3',
      name: 'Nicolas Lopez',
      email: 'nicolas.lopez@example.com',
    },
  ];

  findAll(): User[] {
    return [...this.users];
  }

  findOne(id: string): User {
    const user = this.users.find((u) => u.id === id);
    if (!user) {
      throw new NotFoundException(`Usuario con id "${id}" no encontrado`);
    }
    return user;
  }

  findByEmail(email: string): User | undefined {
    if (!email) return undefined;
    return this.users.find(
      (u) => u.email?.toLowerCase() === email.toLowerCase(),
    );
  }

  create(dto: { name: string; email: string }): User {
    const existingUser = this.findByEmail(dto.email);
    if (existingUser) {
      throw new ConflictException(
        `Ya existe un usuario con el email "${dto.email}"`,
      );
    }

    const nextId = this.generateNextId();
    const newUser: User = {
      id: nextId,
      name: dto.name,
      email: dto.email,
    };
    this.users.push(newUser);
    return newUser;
  }

  update(id: string, dto: Partial<Pick<User, 'name' | 'email'>>): User {
    const userIndex = this.users.findIndex((u) => u.id === id);
    if (userIndex === -1) {
      throw new NotFoundException(`Usuario con id "${id}" no encontrado`);
    }

    if (dto.email !== undefined) {
      const existingUser = this.findByEmail(dto.email);
      if (existingUser && existingUser.id !== id) {
        throw new ConflictException(
          `Ya existe un usuario con el email "${dto.email}"`,
        );
      }
    }

    const existingUser = this.users[userIndex];
    const updatedUser: User = {
      ...existingUser,
      ...dto,
    };
    this.users[userIndex] = updatedUser;
    return updatedUser;
  }

  delete(id: string): void {
    const userIndex = this.users.findIndex((u) => u.id === id);
    if (userIndex === -1) {
      throw new NotFoundException(`Usuario con id "${id}" no encontrado`);
    }
    this.users.splice(userIndex, 1);
  }

  private generateNextId(): string {
    const maxId = this.users.reduce((max, u) => {
      const n = Number.parseInt(u.id, 10);
      return Number.isFinite(n) ? Math.max(max, n) : max;
    }, 0);
    return String(maxId + 1);
  }
}
