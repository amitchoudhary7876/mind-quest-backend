import {
  Controller,
  Post,
  Body,
  Get,
  UseGuards,
  Req,
  Res,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import {
  SignupDto,
  LoginDto,
  VerifyOtpDto,
  ForgotPasswordDto,
  ResetPasswordDto,
} from './dto/auth.dto';
import { AuthGuard } from '@nestjs/passport';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('signup')
  async signup(@Body() signupDto: SignupDto) {
    try {
      return this.authService.signup(signupDto);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  @Post('verify-otp')
  async verifyOtp(@Body() verifyOtpDto: VerifyOtpDto) {
    try {
      return this.authService.verifyOtp(verifyOtpDto);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  @Post('login')
  async login(@Body() loginDto: LoginDto) {
    try {
      return this.authService.login(loginDto);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  @Post('verify-login-otp')
  async verifyLoginOtp(@Body() verifyOtpDto: VerifyOtpDto) {
    try {
      return this.authService.verifyLoginOtp(verifyOtpDto);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  @Post('resend-otp')
  async resendOtp(@Body('email') email: string) {
    try {
      return this.authService.resendOtp(email);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  @Post('forgot-password')
  async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    try {
      return this.authService.forgotPassword(forgotPasswordDto.email);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  @Post('reset-password')
  async resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
    try {
      return this.authService.resetPassword(resetPasswordDto);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  @Get('google')
  @UseGuards(AuthGuard('google'))
  async googleAuth(@Req() req) {
    // Initiates the Google OAuth flow
  }

  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleAuthRedirect(@Req() req, @Res() res) {
    try {
      const { access_token, user } = req.user;
      // Redirect to frontend with token
      // In production use configService.get('FRONTEND_URL')
      const frontendUrl = 'http://localhost:5173';
      // We can also pass user info encoded in base64 if needed, but token is enough usually.
      // The frontend should check for ?token=XYZ param on the /auth route.
      res.redirect(
        `${frontendUrl}/auth/callback?token=${access_token}&user=${encodeURIComponent(JSON.stringify(user))}`,
      );
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  @Get('github')
  @UseGuards(AuthGuard('github'))
  async githubAuth(@Req() req) {
    // Initiates the Github OAuth flow
  }

  @Get('github/callback')
  @UseGuards(AuthGuard('github'))
  async githubAuthRedirect(@Req() req, @Res() res) {
    try {
      const { access_token, user } = req.user;
      const frontendUrl = 'http://localhost:5173';
      res.redirect(
        `${frontendUrl}/auth/callback?token=${access_token}&user=${encodeURIComponent(JSON.stringify(user))}`,
      );
    } catch (error) {
      console.error(error);
      throw error;
    }
  }
}
