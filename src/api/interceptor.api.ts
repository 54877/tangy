import {
  AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from "axios";
import { TOKEN_KEY } from "./utils/token";
import { refreshAccessToken } from "./utils/createApi";

interface RetryRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const isAuthEndpoint = (config: InternalAxiosRequestConfig) => {
  const url = `${config.baseURL ?? ""}${config.url ?? ""}`;
  return /\/(?:login|loginSV|refresh)(?:\/|$|\?)/i.test(url);
};

const setupInterceptors = (instance: AxiosInstance) => {
  instance.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
      const token = sessionStorage.getItem(TOKEN_KEY);
      if (token) config.headers.Authorization = `Bearer ${token}`;
      return config;
    },
    (error: AxiosError) => Promise.reject(error),
  );

  instance.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const originalRequest = error.config as RetryRequestConfig | undefined;
      if (
        error.response?.status !== 401 ||
        !originalRequest ||
        originalRequest._retry ||
        isAuthEndpoint(originalRequest)
      ) {
        throw error;
      }

      originalRequest._retry = true;
      try {
        const token = await refreshAccessToken();
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${token}`;
        return instance(originalRequest);
      } catch {
        sessionStorage.removeItem(TOKEN_KEY);
        globalThis.dispatchEvent(new Event("auth:unauthenticated"));
        throw error;
      }
    },
  );
};

export default setupInterceptors;
