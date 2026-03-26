import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Request,
  Param,
  Patch,
  Query,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SocialService } from './social.service';
import { FriendStatus } from '../auth/friend.entity';

@Controller('social')
@UseGuards(JwtAuthGuard)
export class SocialController {
  constructor(private readonly socialService: SocialService) {}

  @Get('health')
  health() {
    try {
      return { status: 'social service ok' };
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  @Post('request')
  sendRequest(@Request() req, @Body('email') email: string) {
    try {
      return this.socialService.sendFriendRequest(req.user.userId, email);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  @Post('handle/:id')
  handleRequest(
    @Request() req,
    @Param('id') id: string,
    @Body('status') status: FriendStatus.ACCEPTED | FriendStatus.REJECTED,
  ) {
    try {
      return this.socialService.handleFriendRequest(
        req.user.userId,
        id,
        status,
      );
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  @Get('friends')
  getFriends(@Request() req) {
    try {
      return this.socialService.getFriends(req.user.userId);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  @Get('pending')
  getPending(@Request() req) {
    try {
      return this.socialService.getPendingRequests(req.user.userId);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  @Get('search')
  searchUsers(
    @Request() req,
    @Query('q') q: string,
    @Query('offset') offset: string,
  ) {
    try {
      return this.socialService.searchUsers(
        q,
        req.user.userId,
        offset ? parseInt(offset) : 0,
      );
    } catch (error) {
      console.error(error);
      throw error;
    }
  }
}
