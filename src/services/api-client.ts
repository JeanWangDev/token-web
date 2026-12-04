import axios, { AxiosError, type AxiosInstance, type AxiosRequestConfig } from "axios";
import { getToken } from "@/utils/auth-cookie";
import type { ApiEnvelope } from "@/types/api";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

export interface RequestOptions extends Omit<AxiosRequestConfig, "url" | "method"> {
  method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  skipAuth?: boolean;
}

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

class ApiClient {
  private http: AxiosInstance;
  private static instance: ApiClient | null = null;

  private constructor() {
    this.http = axios.create({
      timeout: 15000,
      headers: { Accept: "application/json", "Content-Type": "application/json" },
    });

    this.http.interceptors.request.use((config) => {
      const skip = (config as AxiosRequestConfig & { skipAuth?: boolean }).skipAuth;
      if (!skip) {
        const token = getToken();
        if (token) config.headers.set("Authorization", `Bearer ${token}`);
      }
      return config;
    });

    this.http.interceptors.response.use(
      (response) => response,
      (error: AxiosError<ApiEnvelope<unknown>>) => {
        const status = error.response?.status ?? 500;
        const payload = error.response?.data;
        const message =
          payload?.message ||
          (status === 401 ? "登录状态已失效，请重新登录" : "") ||
          error.message ||
          "请求失败";
        const skip = (error.config as AxiosRequestConfig & { skipAuth?: boolean })?.skipAuth;
        if (status === 401 && !skip) {
          unauthorizedHandler?.();
        }
        return Promise.reject(new ApiError(status, message));
      },
    );
  }

  static getInstance(): ApiClient {
    if (!ApiClient.instance) ApiClient.instance = new ApiClient();
    return ApiClient.instance;
  }

  async request<T>(url: string, options: RequestOptions = {}): Promise<T> {
    const { skipAuth, ...rest } = options;
    const response = await this.http.request<ApiEnvelope<T>>({
      url,
      method: rest.method ?? "GET",
      ...rest,
      ...(skipAuth ? { skipAuth: true } : {}),
    } as AxiosRequestConfig);

    const payload = response.data;
    if (payload && typeof payload === "object" && "code" in payload) {
      if (payload.code !== 0) {
        throw new ApiError(payload.code, payload.message || "请求失败");
      }
      return payload.data;
    }
    return payload as unknown as T;
  }
}

export const api = ApiClient.getInstance();
