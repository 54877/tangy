import * as tus from "tus-js-client";
import { supabase } from "../api/supabse.api";

const MAX_UPLOAD_RETRIES = 3;
const UPLOAD_RETRY_DELAYS = [0, 1000, 3000];

export type UploadTokenResponse = {
  uploadId: string;
  method: string;
  bucket: string;
  path: string;
  token: string;
  endpoint?: string;
  signatureHeader?: string;
  chunkSize?: number;
};

//upload Tus
export const uploadTusVideo = (
  file: File,
  info: UploadTokenResponse,
  onProgress?: (percentage: number) => void,
): Promise<void> => {
  if (!info.endpoint) return Promise.reject(new Error("缺少影片上傳 endpoint"));
  return new Promise<void>((resolve, reject) => {
    const upload = new tus.Upload(file, {
      endpoint: info.endpoint,
      chunkSize: info.chunkSize,
      retryDelays: UPLOAD_RETRY_DELAYS,
      headers: {
        [info.signatureHeader ?? "x-signature"]: info.token,
      },
      metadata: {
        bucketName: info.bucket,
        objectName: info.path,
        contentType: file.type,
        cacheControl: "3600",
      },
      onProgress: (bytesSent, bytesTotal) => {
        onProgress?.(
          bytesTotal > 0
            ? Math.min(100, Math.round((bytesSent / bytesTotal) * 100))
            : 0,
        );
      },
      onError: (error) => {
        const response =
          error instanceof tus.DetailedError
            ? error.originalResponse
            : undefined;
        console.error("[tus-upload:request-failed]", {
          uploadId: info.uploadId,
          endpointHost: new URL(info.endpoint!).host,
          errorMessage: error.message,
          status: response?.getStatus() ?? null,
          responseBody: response?.getBody() ?? null,
        });
        reject(error);
      },
      onSuccess: () => {
        onProgress?.(100);
        resolve();
      },
    });

    upload.start();
  });
};

//upload standard
export const uploadStandardVideo = async (
  files: File[],
  infos: UploadTokenResponse[],
) => {
  if (files.length !== infos.length) {
    throw new Error("影片檔案與上傳授權數量不一致");
  }

  type UploadResult = Awaited<
    ReturnType<ReturnType<typeof supabase.storage.from>["uploadToSignedUrl"]>
  >["data"];

  const uploadOne = async (
    file: File,
    info: UploadTokenResponse,
  ): Promise<UploadResult> => {
    const upload = async (attempt: number): Promise<UploadResult> => {
      const { data, error } = await supabase.storage
        .from(info.bucket)
        .uploadToSignedUrl(info.path, info.token, file, {
          contentType: file.type,
          cacheControl: "3600",
        });

      if (!error) return data;
      if (attempt >= MAX_UPLOAD_RETRIES) throw error;

      const delay = UPLOAD_RETRY_DELAYS[attempt];
      await new Promise((resolve) => setTimeout(resolve, delay));
      return upload(attempt + 1);
    };

    return upload(0);
  };

  return Promise.all(
    files.map((file, index) => uploadOne(file, infos[index])),
  );
};
