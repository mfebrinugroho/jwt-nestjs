import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Session } from '../common/types/session.type';
import { User } from '../common/types/user.type';
import { hashToken } from '../common/utils/hash-token';
import { RefreshTokenPayload } from '../common/types/jwt.type';

@Injectable()
export class SessionService {
  constructor(private readonly prisma: PrismaService) {}

  async getSession(jti: string, tokenHash: string): Promise<Session | null> {
    return this.prisma.session.findFirst({
      where: {
        jti: jti,
        tokenHash: tokenHash,
        revokedAt: null,
      },
    });
  }

  async createSession(
    user: User,
    refreshToken: RefreshTokenPayload,
  ): Promise<Session> {
    return this.prisma.session.create({
      data: {
        userId: user.id,
        jti: refreshToken.jti,
        tokenHash: hashToken(refreshToken.token),
        expiresAt: new Date(refreshToken.expiresAt * 1000),
      },
    });
  }

  async updateSession(jti: string) {
    return this.prisma.session.update({
      where: {
        jti: jti,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  }
}
