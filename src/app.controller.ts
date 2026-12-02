import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from './common/decorators/public.decorator';
import { SkipMaintenance } from './common/decorators/skip-maintenance.decorator';
import { HealthSuccessResponseDto } from './common/dto/responses/health-response.dto';

@ApiTags('Health')
@Public()
@SkipMaintenance()
@Controller()
export class AppController {
  @Get('health')
  @ApiOperation({ summary: 'Health check' })
  @ApiOkResponse({ type: HealthSuccessResponseDto })
  health() {
    return {
      status: 'ok',
      uptime: process.uptime(),
      timestamp: Date.now(),
    };
  }
}
