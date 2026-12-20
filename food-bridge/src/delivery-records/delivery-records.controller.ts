import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'node:path';
import { mkdirSync } from 'node:fs';
import { DeliveryRecordsService } from './delivery-records.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guards.js';
import { RolesGuard } from '../common/roles.guard.js';
import { Roles } from '../common/roles.decorator.js';
import { CurrentUser } from '../common/current-user.decorator.js';
import type { AuthUser } from '../common/current-user.decorator.js';
import { UserRole } from '../common/user-role.enum.js';
import { DisputeDeliveryDto } from './dto/dispute-delivery.dto.js';
import { ReportDeliveryDto } from './dto/report-delivery.dto.js';

@ApiTags('Delivery records')
@ApiBearerAuth('access-token')
@Controller('delivery-records')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DeliveryRecordsController {
  constructor(
    private readonly deliveryRecordsService: DeliveryRecordsService,
  ) {}

  // Volunteer reports delivery and may attach a proof-of-delivery photo
  // (multipart form field "proofPhoto", image only, max 5 MB).
  @Post('assignments/:assignmentId/report')
  @HttpCode(201)
  @Roles(UserRole.VOLUNTEER)
  @UseInterceptors(
    FileInterceptor('proofPhoto', {
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          const dir = 'uploads/delivery-proofs';
          mkdirSync(dir, { recursive: true });
          cb(null, dir);
        },
        filename: (_req, file, cb) => {
          const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
          cb(null, `${unique}${extname(file.originalname).toLowerCase()}`);
        },
      }),
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) {
          return cb(new BadRequestException('Proof photo must be an image'), false);
        }
        cb(null, true);
      },
    }),
  )
  report(
    @CurrentUser() user: AuthUser,
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @Body() dto: ReportDeliveryDto,
    @UploadedFile() proofPhoto?: Express.Multer.File,
  ) {
    const proofPhotoPath = proofPhoto
      ? `/uploads/delivery-proofs/${proofPhoto.filename}`
      : null;
    return this.deliveryRecordsService.report(
      user.userId,
      assignmentId,
      dto,
      proofPhotoPath,
    );
  }

  @Post(':id/confirm')
  @HttpCode(200)
  @Roles(UserRole.NGO)
  confirm(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.deliveryRecordsService.confirm(user.userId, id);
  }

  @Post(':id/dispute')
  @HttpCode(200)
  @Roles(UserRole.NGO)
  dispute(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DisputeDeliveryDto,
  ) {
    return this.deliveryRecordsService.dispute(user.userId, id, dto);
  }
}

