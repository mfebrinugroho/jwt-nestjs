import { Injectable } from '@nestjs/common';
import { RegisterDto } from '../auth/dto/register.schema';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async registerUser(data: RegisterDto) {
    return this.prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        password: bcrypt.hashSync(data.password, 12),
      },
    });
  }
}
