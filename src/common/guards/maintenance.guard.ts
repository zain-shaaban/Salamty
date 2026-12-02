import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SKIP_MAINTENANCE_KEY } from '../decorators/skip-maintenance.decorator.js';
import { Role } from '../enums/role.enum.js';
import { SettingsService } from '../../settings/settings.service.js';

const DEFAULT_MAINTENANCE_MESSAGE =
  'The service is under maintenance. Please try again later.';

@Injectable()
export class MaintenanceGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly settingsService: SettingsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() !== 'http') return true;

    const skip = this.reflector.getAllAndOverride<boolean>(
      SKIP_MAINTENANCE_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (skip) return true;

    const { user } = context
      .switchToHttp()
      .getRequest<{ user?: { role: Role } }>();
    if (user?.role === Role.ADMIN) return true;

    const { maintenanceMode, maintenanceMessage } =
      await this.settingsService.getMaintenanceState();
    if (!maintenanceMode) return true;

    throw new ServiceUnavailableException(
      maintenanceMessage || DEFAULT_MAINTENANCE_MESSAGE,
    );
  }
}
