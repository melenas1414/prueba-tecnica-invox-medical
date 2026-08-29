import { Controller, Post, Body, Get, UseGuards } from '@nestjs/common';
import { AuthService, SaveProfileDto } from './auth.service';
import { CognitoAuthGuard, AuthenticatedUser } from './cognito-auth.guard';
import { CurrentUser } from './current-user.decorator';

@Controller('profile')
@UseGuards(CognitoAuthGuard)
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('me')
  async getMyProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.getMyProfile(user);
  }

  @Post('me')
  async saveMyProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SaveProfileDto,
  ) {
    return this.authService.saveMyProfile(user, dto);
  }
}
