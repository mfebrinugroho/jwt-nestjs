import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.schema';
import * as argon2 from 'argon2';
import { JwtAccessTokenService } from '../common/services/jwt-access-token.service';
import { JwtRefreshTokenService } from '../common/services/jwt-refresh-token.service';
import { hashToken } from '../common/utils/hash-token';
import { SessionService } from '../session/session.service';
import { TokenBlacklistService } from '../common/services/token-blacklist.service';
import { RegisterDto } from './dto/register.schema';
import { UserService } from '../user/user.service';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private sessionService: SessionService,
    private jwtAccessTokenService: JwtAccessTokenService,
    private jwtRefreshTokenService: JwtRefreshTokenService,
    private tokenBlacklistService: TokenBlacklistService,
    private userService: UserService,
  ) {}

  async register(data: RegisterDto) {
    const existingUser = await this.prisma.user.findUnique({
      where: {
        email: data.email,
      },
    });

    if (existingUser) {
      throw new ConflictException('Email sudah digunakan');
    }

    const user = await this.userService.registerUser(data);

    return { user };
  }

  async login(data: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: {
        email: data.email,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Email atau password salah');
    }

    const isPasswordValid = await argon2.verify(user.password, data.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Email atau password salah');
    }

    const accessToken = await this.jwtAccessTokenService.generate(user);
    const refreshToken = await this.jwtRefreshTokenService.generate(user);

    await this.sessionService.createSession(user, refreshToken);

    const { password, ...safeUser } = user;

    return {
      user: safeUser,
      accessToken,
      refreshToken: refreshToken.token,
    };
  }

  async refresh(refreshToken: string) {
    try {
      const payload = await this.jwtRefreshTokenService.decode(refreshToken);

      if (payload.type !== 'refresh' || !payload.sub) {
        return null;
      }

      const refreshTokenHash = hashToken(refreshToken);

      const session = await this.sessionService.getSession(
        payload.jti,
        refreshTokenHash,
      );

      if (!session) {
        return null;
      }

      if (session.expiresAt < new Date()) {
        return null;
      }

      const user = await this.prisma.user.findUnique({
        where: {
          id: session.userId,
        },
        select: {
          id: true,
          name: true,
          email: true,
        },
      });

      if (!user) {
        return null;
      }

      const accessToken = await this.jwtAccessTokenService.generate(user);

      return accessToken;
    } catch (error) {
      return null;
    }
  }

  async logout(refreshToken: string, accessToken?: string) {
    if (refreshToken) {
      const payloadRefresh =
        await this.jwtRefreshTokenService.decode(refreshToken);

      if ((payloadRefresh.type ?? null) !== 'refresh') {
        return null;
      }

      this.sessionService.updateSession(payloadRefresh.jti);
    }

    if (accessToken) {
      try {
        const payloadAccess =
          await this.jwtAccessTokenService.decode(accessToken);

        if ((payloadAccess.type ?? null) !== 'access') {
          return null;
        }

        const expiresAt = payloadAccess.exp - Math.floor(Date.now() / 1000);

        this.tokenBlacklistService.revoke(payloadAccess.jti, expiresAt);
      } catch (error) {}
    }
  }

  async getMe(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('User tidak ditemukan');
    }

    return user;
  }
}
