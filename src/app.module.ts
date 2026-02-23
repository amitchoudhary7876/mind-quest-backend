import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { ProfileModule } from './profile/profile.module';
import { GameModule } from './game/game.module';
import { MiniGameModule } from './mini-game/mini-game.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { SocialModule } from './social/social.module';
import { ChatModule } from './chat/chat.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    DatabaseModule,
    AuthModule,
    ProfileModule,
    GameModule,
    MiniGameModule,
    DashboardModule,
    SocialModule,
    ChatModule,
  ],
})
export class AppModule {}
