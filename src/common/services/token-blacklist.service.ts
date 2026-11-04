import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import type { Cache } from 'cache-manager';

@Injectable()
export class TokenBlacklistService {
  private readonly PREFIX = 'jwt:blacklist:';

  constructor(
    @Inject(CACHE_MANAGER)
    private readonly cacheManager: Cache,
  ) {}

  async revoke(jti: string, expiresAt: number): Promise<void> {
    if (expiresAt <= 0) {
      return;
    }

    const key = `${this.PREFIX}${jti}`;
    const ttl = expiresAt * 1000;

    await this.cacheManager.set(key, true, ttl);
  }

  async isRevoked(jti: string): Promise<boolean> {
    const key = `${this.PREFIX}${jti}`;

    const isRevoked = await this.cacheManager.get<boolean>(key);

    return isRevoked === true;
  }
}
