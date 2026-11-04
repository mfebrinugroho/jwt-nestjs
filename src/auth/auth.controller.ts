import { Body, Controller, Get, Post, Req, Res } from '@nestjs/common';
import { AuthService } from './auth.service';
import { loginSchema } from './dto/login.schema';
import { registerSchema } from './dto/register.schema';
import type { LoginDto } from './dto/login.schema';
import type { RegisterDto } from './dto/register.schema';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import type { Response, Request } from 'express';
import { UserService } from '../user/user.service';
import { Public } from './decorators/public.decorator';
import { GuestOnly } from './decorators/guest-only.decorator';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly userService: UserService,
  ) {}

  @GuestOnly()
  @Post('register')
  async register(
    @Body(new ZodValidationPipe(registerSchema)) body: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const user = await this.userService.registerUser(body);

    return {
      success: true,
      message: 'Register berhasil',
      data: {
        user: user,
      },
    };
  }

  @GuestOnly()
  @Post('login')
  async login(
    @Body(new ZodValidationPipe(loginSchema)) body: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const token = await this.authService.login(body);

    res.cookie('refresh_token', token.refreshToken, {
      httpOnly: true,
      secure: process.env.APP_ENV === 'production',
      sameSite: 'lax',
      path: '/api/auth',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.set({
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      Pragma: 'no-cache',
      Expires: '0',
      'Surrogate-Control': 'no-store',
    });

    return {
      success: true,
      message: 'Login berhasil',
      data: {
        accessToken: token.accessToken,
        user: token.user,
      },
    };
  }

  @Public()
  @Post('refresh')
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = req.cookies.refresh_token;

    if (!refreshToken) {
      return {
        success: false,
        message: 'Refresh token tidak ditemukan',
      };
    }

    const result = await this.authService.refresh(refreshToken);

    if (!result) {
      return {
        success: false,
        message: 'Refresh token tidak valid atau sudah expired.',
      };
    }

    res.set({
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      Pragma: 'no-cache',
      Expires: '0',
      'Surrogate-Control': 'no-store',
    });

    return {
      success: true,
      message: 'Access token berhasil diperbarui',
      data: {
        accessToken: result,
      },
    };
  }

  @Post('logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const refreshToken = req.cookies.refresh_token;
    const accessToken = req.headers.authorization?.split(' ')[1];

    await this.authService.logout(refreshToken, accessToken);

    res.clearCookie('refresh_token', {
      httpOnly: true,
      secure: process.env.APP_ENV === 'production',
      sameSite: 'lax',
      path: '/api/auth',
    });

    res.set({
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      Pragma: 'no-cache',
      Expires: '0',
      'Surrogate-Control': 'no-store',
    });

    return {
      success: true,
      message: 'Logout berhasil',
    };
  }

  @Get('me')
  async me(@Req() req: Request) {
    const user = req.user;

    return {
      success: true,
      message: 'Data profil berhasil didapatkan',
      data: user,
    };
  }
}
