import { Controller, Post, Get, Patch, Body, UseGuards, Request } from '@nestjs/common';
import { ProfileService } from './profile.service';
import { CreateProfileDto, UpdateInterestsDto } from './dto/profile.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('profile')
@UseGuards(JwtAuthGuard)
export class ProfileController {
  constructor(private profileService: ProfileService) {}

  @Post()
  async createProfile(@Request() req, @Body() createProfileDto: CreateProfileDto) {
    return this.profileService.createOrUpdateProfile(req.user.userId, createProfileDto);
  }

  @Get()
  async getProfile(@Request() req) {
    return this.profileService.getProfile(req.user.userId);
  }

  @Patch('interests')
  async updateInterests(@Request() req, @Body() updateInterestsDto: UpdateInterestsDto) {
    return this.profileService.updateInterests(req.user.userId, updateInterestsDto);
  }
}
