// Cached merged OpenAPI spec for /api/docs-json.
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OpenApiDocument } from './aggregate-openapi';
import { loadMergedOpenApi } from './swagger-loader';

@Injectable()
export class SwaggerDocsService implements OnModuleInit {
  private readonly logger = new Logger(SwaggerDocsService.name);
  private spec: OpenApiDocument = { paths: {} };

  constructor(private readonly config: ConfigService) {}

  // Load spec once when the module starts.
  async onModuleInit() {
    this.spec = await loadMergedOpenApi(this.config, this.logger);
  }

  // Snapshot loaded at startup (see refresh for reload).
  getSpec(): OpenApiDocument {
    return this.spec;
  }

  // Re-fetch and merge specs when downstream services change.
  async refresh(): Promise<OpenApiDocument> {
    this.spec = await loadMergedOpenApi(this.config, this.logger);
    return this.spec;
  }
}
