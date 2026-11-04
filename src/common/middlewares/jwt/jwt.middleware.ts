import {
  Injectable,
  NestMiddleware,
  UnauthorizedException,
} from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { JwtAccessTokenService } from '../../services/jwt-access-token.service';
import { TokenBlacklistService } from '../../services/token-blacklist.service';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class JwtMiddleware implements NestMiddleware {
  constructor(
    private readonly jwtAccessTokenService: JwtAccessTokenService,
    private readonly tokenBlacklistService: TokenBlacklistService,
    private readonly prisma: PrismaService,
  ) {}

  async use(req: Request, res: Response, next: NextFunction) {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Unauthenticated');
    }

    const accessToken = authorization.slice(7);

    try {
      const payload = await this.jwtAccessTokenService.decode(accessToken);

      if ((payload.type ?? null) !== 'access') {
        throw new UnauthorizedException('Invalid token type');
      }

      const isRevoked = await this.tokenBlacklistService.isRevoked(payload.jti);

      if (isRevoked) {
        throw new UnauthorizedException('Token has been revoked');
      }

      const user = await this.prisma.user.findUnique({
        where: {
          id: Number(payload.sub),
        },
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      req.user = user;
      req.jwtPayload = payload;

      next();
    } catch {
      throw new UnauthorizedException('Unauthenticated');
    }
  }
}
