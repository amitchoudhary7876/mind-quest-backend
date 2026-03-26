import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ProfileService } from './profile.service';
import { CreateProfileDto, UpdateInterestsDto } from './dto/profile.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('profile')
@UseGuards(JwtAuthGuard)
export class ProfileController {
  constructor(private profileService: ProfileService) {}

  @Post()
  async createProfile(
    @Request() req,
    @Body() createProfileDto: CreateProfileDto,
  ) {
    try {
      return this.profileService.createOrUpdateProfile(
        req.user.userId,
        createProfileDto,
      );
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  @Get()
  async getProfile(@Request() req) {
    try {
      return this.profileService.getProfile(req.user.userId);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  @Patch('interests')
  async updateInterests(
    @Request() req,
    @Body() updateInterestsDto: UpdateInterestsDto,
  ) {
    try {
      return this.profileService.updateInterests(
        req.user.userId,
        updateInterestsDto,
      );
    } catch (error) {
      console.error(error);
      throw error;
    }
  }
}
