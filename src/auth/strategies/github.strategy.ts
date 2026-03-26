import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-github2';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../auth.service';

@Injectable()
export class GithubStrategy extends PassportStrategy(Strategy, 'github') {
  constructor(
    private configService: ConfigService,
    private authService: AuthService,
  ) {
    super({
      clientID: configService.get('GITHUB_CLIENT_ID') || 'mock-client-id',
      clientSecret:
        configService.get('GITHUB_CLIENT_SECRET') || 'mock-client-secret',
      callbackURL:
        configService.get('GITHUB_CALLBACK_URL') ||
        'http://localhost:3003/auth/github/callback',
      scope: ['user:email'],
    });
  }

  async validate(
    accessToken: string,
    refreshToken: string,
    profile: any,
    done: Function,
  ): Promise<any> {
    const { user, access_token } = await this.authService.validateSocialUser(
      profile,
      'github',
    );
    const payload = { user, access_token };
    done(null, payload);
  }
}
