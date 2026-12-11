import { Injectable } from '@nestjs/common';
import { RegisterDto } from '../auth/dto/register.schema';
import { PrismaService } from '../prisma/prisma.service';
import * as argon2 from 'argon2';
import { ARGON2_OPTIONS } from '../common/config/argon2.config';

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async registerUser(data: RegisterDto) {
    const hashedPassword = await argon2.hash(data.password, ARGON2_OPTIONS);

    return this.prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        password: hashedPassword,
      },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }
}
