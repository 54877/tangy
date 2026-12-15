import axios from "axios";
import setupInterceptors from "../interceptor.api";
import { TOKEN_KEY } from "./token";
import { addInFlightDeduplication } from "./inFlightRequest";

export const createApi = (endpoint: string) => {
  return addInFlightDeduplication(axios.create({
    baseURL: `${import.meta.env.VITE_API_URL}/tangy/${endpoint}`,
    withCredentials: true,
  }));
};

export const createTokenApi = (endpoint: string) => {
  const api = axios.create({
    baseURL: `${import.meta.env.VITE_API_URL}/tangy/${endpoint}`,
    withCredentials: true,
  });

  addInFlightDeduplication(api);
  setupInterceptors(api);

  return api;
};

// refresh 專用
export const refreshApi = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL}/tangy`,
  withCredentials: true,
});

let refreshPromise: Promise<string> | null = null;

// 全站共用同一個 refresh 請求
export const refreshAccessToken = () => {
  refreshPromise ??= refreshApi
    .post("/refresh")
    .then(({ data }) => {
      const accessToken = data.dataSet.accessToken as string;
      sessionStorage.setItem(TOKEN_KEY, accessToken);
      console.log("Refresh");
      return accessToken;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
};

export const clearRefreshState = () => {
  refreshPromise = null;
};
