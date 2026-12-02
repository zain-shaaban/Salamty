import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { UpdateAppConfigDto } from './dto/requests/update-app-config.dto.js';

const APP_CONFIG_SELECT = {
  lastVersion: true,
  requiredVersion: true,
  downloadURL: true,
  maintenanceMode: true,
  maintenanceMessage: true,
  createdAt: true,
  updatedAt: true,
} as const;

const MAINTENANCE_CACHE_TTL_MS = 5_000;

type MaintenanceState = {
  maintenanceMode: boolean;
  maintenanceMessage: string | null;
};

@Injectable()
export class SettingsService {
  private maintenanceCache: {
    state: MaintenanceState;
    expiresAt: number;
  } | null = null;

  constructor(private readonly prisma: PrismaService) {}

  async getMaintenanceState(): Promise<MaintenanceState> {
    if (this.maintenanceCache && this.maintenanceCache.expiresAt > Date.now()) {
      return this.maintenanceCache.state;
    }

    const config = await this.prisma.appConfig.findFirst({
      select: { maintenanceMode: true, maintenanceMessage: true },
    });
    const state = config ?? {
      maintenanceMode: false,
      maintenanceMessage: null,
    };

    this.maintenanceCache = {
      state,
      expiresAt: Date.now() + MAINTENANCE_CACHE_TTL_MS,
    };
    return state;
  }

  async getAppConfig() {
    const config = await this.prisma.appConfig.findFirst({
      select: APP_CONFIG_SELECT,
    });

    if (!config) {
      throw new NotFoundException('App config not found');
    }

    return config;
  }

  async updateAppConfig(dto: UpdateAppConfigDto) {
    const data = Object.fromEntries(
      Object.entries(dto).filter(([, value]) => value !== undefined),
    );

    if (Object.keys(data).length === 0) {
      throw new BadRequestException('At least one field must be provided');
    }

    const existing = await this.prisma.appConfig.findFirst();
    if (!existing) {
      throw new NotFoundException('App config not found');
    }

    const updated = await this.prisma.appConfig.update({
      where: { id: existing.id },
      data,
      select: APP_CONFIG_SELECT,
    });
    this.maintenanceCache = null;

    return updated;
  }
}
