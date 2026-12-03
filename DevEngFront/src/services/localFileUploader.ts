/**
 * Local-disk replacement for the S3 multipart uploader used in the local demo.
 *
 * Uploads a chat attachment to the Node backend at `POST /sessions/:id/files/upload`,
 * which writes the file under `<LOCAL_UPLOADS_DIR>/<sessionId>/...` and returns the
 * server-assigned `uniqueName` (relative path) and original filename.
 *
 * Mirrors the public surface of `S3MultipartUploadService` (uploadFile + cancelUpload),
 * so the chat UI can swap between the two without further changes. Progress events are
 * emitted via `XMLHttpRequest.upload.onprogress` so the existing percentage UI keeps working.
 */

export interface LocalUploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

export interface LocalFileUploadResult {
  uniqueName: string;
  originalName: string;
}

const apiBaseUrl = (): string => {
  const fromEnv = (import.meta as { env?: Record<string, string> }).env?.VITE_API_URL;
  return fromEnv || "http://localhost:3000";
};

export default class LocalFileUploader {
  private xhr: XMLHttpRequest | null = null;
  private cancelled = false;

  async uploadFile(
    sessionId: string,
    file: File,
    onProgress?: (progress: LocalUploadProgress) => void
  ): Promise<LocalFileUploadResult> {
    this.cancelled = false;

    const formData = new FormData();
    formData.append("file", file);

    return new Promise<LocalFileUploadResult>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      this.xhr = xhr;

      xhr.open("POST", `${apiBaseUrl()}/sessions/${sessionId}/files/upload`, true);
      xhr.withCredentials = true;

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          onProgress({
            loaded: event.loaded,
            total: event.total,
            percentage: Math.round((event.loaded / event.total) * 100),
          });
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const parsed = JSON.parse(xhr.responseText) as LocalFileUploadResult;
            if (!parsed?.uniqueName || !parsed?.originalName) {
              reject(new Error("Upload response missing uniqueName / originalName"));
              return;
            }
            resolve(parsed);
          } catch {
            reject(new Error("Could not parse upload response"));
          }
        } else {
          reject(new Error(`Upload failed: ${xhr.status} ${xhr.statusText}`));
        }
      };

      xhr.onerror = () => reject(new Error("Network error during upload"));
      xhr.onabort = () => reject(new Error("Upload cancelled"));

      xhr.send(formData);
    });
  }

  async cancelUpload(): Promise<void> {
    if (this.cancelled) return;
    this.cancelled = true;
    this.xhr?.abort();
    this.xhr = null;
  }
}
