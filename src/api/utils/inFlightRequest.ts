import type { AxiosInstance, AxiosRequestConfig, AxiosResponse } from "axios";
import { TOKEN_KEY } from "./token";

const inFlightRequests = new Map<string, Promise<AxiosResponse>>();

const toKeyText = (value: unknown): string => {
  if (value instanceof FormData) {
    return JSON.stringify(Array.from(value.entries()));
  }
  if (value instanceof URLSearchParams) return value.toString();
  return JSON.stringify(value) ?? "undefined";
};

//api去重
export const addInFlightDeduplication = (api: AxiosInstance) => {
  const deduplicate = <T extends AxiosResponse>(
    method: string,
    url: string,
    data: unknown,
    config: AxiosRequestConfig | undefined,
    send: (config: AxiosRequestConfig | undefined) => Promise<T>,
  ) => {
    const sharedConfig = config ? { ...config } : undefined;
    if (sharedConfig) delete sharedConfig.signal;
    const key = JSON.stringify([
      method,
      `${api.defaults.baseURL ?? ""}${url}`,
      toKeyText(sharedConfig?.params),
      toKeyText(data),
      sessionStorage.getItem(TOKEN_KEY),
    ]);
    const existing = inFlightRequests.get(key);
    if (existing !== undefined) return existing;

    const request = send(sharedConfig).finally(() => {
      inFlightRequests.delete(key);
    });
    inFlightRequests.set(key, request);
    return request;
  };

  type ConfigSender = (
    url: string,
    config?: AxiosRequestConfig,
  ) => Promise<AxiosResponse>;
  type BodySender = (
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig,
  ) => Promise<AxiosResponse>;

  const wrapConfigMethod = (
    method: "get" | "delete",
    send: ConfigSender,
    requestData: (config?: AxiosRequestConfig) => unknown = () => undefined,
  ) =>
    ((url: string, config?: AxiosRequestConfig) =>
      deduplicate(method, url, requestData(config), config, (sharedConfig) =>
        send(url, sharedConfig),
      )) as AxiosInstance[typeof method];

  const wrapBodyMethod = (method: "post" | "put" | "patch", send: BodySender) =>
    ((url: string, data?: unknown, config?: AxiosRequestConfig) =>
      deduplicate(method, url, data, config, (sharedConfig) =>
        send(url, data, sharedConfig),
      )) as AxiosInstance[typeof method];

  const originalGet = api.get.bind(api);
  api.get = wrapConfigMethod("get", originalGet);

  const originalDelete = api.delete.bind(api);
  api.delete = wrapConfigMethod(
    "delete",
    originalDelete,
    (config) => config?.data,
  );

  const originalPost = api.post.bind(api);
  api.post = wrapBodyMethod("post", originalPost);

  const originalPut = api.put.bind(api);
  api.put = wrapBodyMethod("put", originalPut);

  const originalPatch = api.patch.bind(api);
  api.patch = wrapBodyMethod("patch", originalPatch);

  return api;
};
