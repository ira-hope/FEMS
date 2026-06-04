// HTTP client to extinguisher internal APIs.
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

interface PaginatedPayload {
  data: Record<string, unknown>[];
  meta?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

@Injectable()
export class ExtinguisherClient {
  private readonly logger = new Logger(ExtinguisherClient.name);

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {}

  private get headers() {
    return { 'X-Service-Key': this.config.get<string>('SERVICE_INTERNAL_KEY', '') };
  }

  private get baseUrl() {
    return this.config.get<string>('EXTINGUISHER_SERVICE_URL', 'http://localhost:3003');
  }

  async getExpired(): Promise<Record<string, unknown>[]> {
    return this.fetchAllPages(`${this.baseUrl}/api/internal/extinguishers/expired`);
  }

  async getExpiringSoon(): Promise<Record<string, unknown>[]> {
    return this.fetchAllPages(`${this.baseUrl}/api/internal/extinguishers/expiring`);
  }

  async getStockSummary(period: 'day' | 'month' | 'year') {
    const { data } = await firstValueFrom(
      this.http.get(`${this.baseUrl}/api/internal/extinguishers/stock-summary`, {
        headers: this.headers,
        params: { period },
      }),
    );
    return data;
  }

  async getInspectionStatusSummary() {
    const { data } = await firstValueFrom(
      this.http.get(`${this.baseUrl}/api/internal/inspections/status-summary`, {
        headers: this.headers,
      }),
    );
    return data;
  }

  async getMaintenanceHistory(page = 1, limit = 100): Promise<Record<string, unknown>[]> {
    const { data } = await this.fetchPage(
      `${this.baseUrl}/api/internal/maintenance`,
      page,
      limit,
    );
    return data;
  }

  async getAllMaintenanceHistory(): Promise<Record<string, unknown>[]> {
    return this.fetchAllPages(`${this.baseUrl}/api/internal/maintenance`, { limit: '500' });
  }

  private async fetchPage(
    url: string,
    page: number,
    limit: number,
  ): Promise<PaginatedPayload> {
    const { data } = await firstValueFrom(
      this.http.get(url, {
        headers: this.headers,
        params: { page: String(page), limit: String(limit) },
      }),
    );
    return this.unwrapPaginated(data);
  }

  private async fetchAllPages(
    url: string,
    baseParams: Record<string, string> = {},
  ): Promise<Record<string, unknown>[]> {
    const limit = Number(baseParams.limit ?? 500);
    let page = Number(baseParams.page ?? 1);
    const all: Record<string, unknown>[] = [];
    let totalPages = 1;

    do {
      const { data } = await firstValueFrom(
        this.http.get(url, {
          headers: this.headers,
          params: { ...baseParams, page: String(page), limit: String(limit) },
        }),
      );

      const payload = this.unwrapPaginated(data);
      all.push(...payload.data);
      totalPages = payload.meta?.totalPages ?? 1;
      page += 1;
    } while (page <= totalPages);

    return all;
  }

  private unwrapPaginated(data: unknown): PaginatedPayload {
    if (Array.isArray(data)) {
      return { data: data as Record<string, unknown>[] };
    }
    if (data && typeof data === 'object' && 'data' in data) {
      const inner = (data as PaginatedPayload).data;
      return {
        data: Array.isArray(inner) ? inner : [],
        meta: (data as PaginatedPayload).meta,
      };
    }
    this.logger.warn('Unexpected internal API response shape');
    return { data: [] };
  }
}
