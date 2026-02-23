import { Controller, Post, Get, Body, UseGuards, Request, Param, Patch, Query } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SocialService } from './social.service';
import { FriendStatus } from '../auth/friend.entity';

@Controller('social')
@UseGuards(JwtAuthGuard)
export class SocialController {
  constructor(private readonly socialService: SocialService) {}

  @Get('health')
  health() {
    return { status: 'social service ok' };
  }

  @Post('request')
  sendRequest(@Request() req, @Body('email') email: string) {
    return this.socialService.sendFriendRequest(req.user.userId, email);
  }

  @Post('handle/:id')
  handleRequest(
    @Request() req,
    @Param('id') id: string,
    @Body('status') status: FriendStatus.ACCEPTED | FriendStatus.REJECTED,
  ) {
    return this.socialService.handleFriendRequest(req.user.userId, id, status);
  }

  @Get('friends')
  getFriends(@Request() req) {
    return this.socialService.getFriends(req.user.userId);
  }

  @Get('pending')
  getPending(@Request() req) {
    return this.socialService.getPendingRequests(req.user.userId);
  }

  @Get('search')
  searchUsers(@Request() req, @Query('q') q: string, @Query('offset') offset: string) {
    return this.socialService.searchUsers(q, req.user.userId, offset ? parseInt(offset) : 0);
  }
}
