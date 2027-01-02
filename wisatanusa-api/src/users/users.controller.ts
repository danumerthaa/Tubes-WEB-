import { Body, Controller, Delete, Get, Patch, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Ambil profil user yang sedang login' })
  getMe(@Request() req: { user: { sub: string } }) {
    return this.usersService.getMe(req.user.sub);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update profil user yang sedang login' })
  updateMe(@Request() req: { user: { sub: string } }, @Body() dto: UpdateUserDto) {
    return this.usersService.updateMe(req.user.sub, dto);
  }

  @Delete('me')
  @ApiOperation({ summary: 'Hapus akun user yang sedang login' })
  deleteMe(@Request() req: { user: { sub: string } }) {
    return this.usersService.deleteMe(req.user.sub);
  }
}