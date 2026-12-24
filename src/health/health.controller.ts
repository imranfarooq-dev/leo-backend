import { Controller, Get } from '@nestjs/common';
import { Public } from '@/src/comon/decorators/public.decorator';

@Controller('health')
export class HealthController {
  @Public()
  @Get()
  check() {
    return { status: 'ok' };
  }
}
