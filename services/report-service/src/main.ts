// Report service entry — Nest bootstrap on port 3007.
import { bootstrapService } from '@fems/shared';
import { AppModule } from './app.module';

// Shared bootstrap: global prefix /api, Swagger, validation pipe.
bootstrapService({
  appModule: AppModule,
  serviceName: 'Report Service',
  defaultPort: 3007,
});
