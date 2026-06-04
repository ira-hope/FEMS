// Axios wrapper for inter-service HTTP with shared service key.

import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';

// Thin typed wrapper around a preconfigured Axios instance.
export class BaseHttpClient {
  private readonly client: AxiosInstance;

  constructor(baseURL: string, serviceKey: string) {
    this.client = axios.create({
      baseURL,
      headers: {
        'X-Service-Key': serviceKey,
        'Content-Type': 'application/json',
      },
      timeout: 15_000,
    });
  }

  // GET and return response body
  async get<T>(path: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.get<T>(path, config);
    return response.data;
  }

  // POST JSON body
  async post<T>(
    path: string,
    body?: unknown,
    config?: AxiosRequestConfig,
  ): Promise<T> {
    const response = await this.client.post<T>(path, body, config);
    return response.data;
  }

  // PUT JSON body
  async put<T>(
    path: string,
    body?: unknown,
    config?: AxiosRequestConfig,
  ): Promise<T> {
    const response = await this.client.put<T>(path, body, config);
    return response.data;
  }

  // PATCH JSON body
  async patch<T>(
    path: string,
    body?: unknown,
    config?: AxiosRequestConfig,
  ): Promise<T> {
    const response = await this.client.patch<T>(path, body, config);
    return response.data;
  }

  // DELETE and return response body
  async delete<T>(path: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.delete<T>(path, config);
    return response.data;
  }
}
