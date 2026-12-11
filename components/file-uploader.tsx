"use client";

import * as React from "react";
import { Eye, Upload, X, FileImage } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  UPLOAD_LIMITS,
  formatBytes,
  publicUrlFromKey,
  type UploadKind,
} from "@/lib/upload-limits";

interface FileUploaderProps {
  kind: UploadKind;
  /** Hidden form field that will hold the uploaded R2 key. */
  name: string;
  defaultValue?: string;
  /** Full CDN URL when the key alone is not enough on the client. */
  defaultPublicUrl?: string;
  label?: string;
  helperText?: string;
  className?: string;
  /** Optional: notify parent of new key. */
  onUploaded?: (key: string, publicUrl: string) => void;
}

interface UploadState {
  status: "idle" | "uploading" | "done" | "error";
  progress: number;
  key?: string;
  publicUrl?: string;
  fileName?: string;
  error?: string;
}

function initialUploadState(
  defaultValue?: string,
  defaultPublicUrl?: string,
): UploadState {
  if (!defaultValue) {
    return { status: "idle", progress: 0 };
  }
  return {
    status: "done",
    progress: 100,
    key: defaultValue,
    publicUrl: defaultPublicUrl ?? publicUrlFromKey(defaultValue),
    fileName: "Uploaded file",
  };
}

export function FileUploader({
  kind,
  name,
  defaultValue,
  defaultPublicUrl,
  label,
  helperText,
  className,
  onUploaded,
}: FileUploaderProps) {
  const [state, setState] = React.useState<UploadState>(() =>
    initialUploadState(defaultValue, defaultPublicUrl),
  );
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const limits = UPLOAD_LIMITS[kind];

  const previewUrl = state.publicUrl;

  function openPreview() {
    if (!previewUrl) {
      toast.error(
        "Preview unavailable. Set NEXT_PUBLIC_R2_PUBLIC_BASE_URL to match your R2 public domain.",
      );
      return;
    }
    setPreviewOpen(true);
  }

  async function handleFile(file: File) {
    if (!limits.mime.test(file.type)) {
      const message = `Unsupported file type: ${file.type || "unknown"}. Allowed: ${limits.accept}.`;
      setState({ status: "error", progress: 0, error: message });
      toast.error(message);
      return;
    }
    if (file.size <= 0) {
      const message = "File is empty.";
      setState({ status: "error", progress: 0, error: message });
      toast.error(message);
      return;
    }
    if (file.size > limits.maxBytes) {
      const message = `${file.name} is ${formatBytes(file.size)}. Max ${limits.label} for ${kind}.`;
      setState({ status: "error", progress: 0, error: message });
      toast.error(message);
      return;
    }

    setState({ status: "uploading", progress: 0, fileName: file.name });
    try {
      const presignRes = await fetch("/api/upload/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          contentType: file.type,
          contentLength: file.size,
        }),
      });
      if (!presignRes.ok) {
        const err = await presignRes.json().catch(() => ({}));
        throw new Error(err.error ?? "Failed to prepare upload");
      }
      const presign = (await presignRes.json()) as {
        uploadUrl: string;
        key: string;
        publicUrl: string;
        headers: Record<string, string>;
      };

      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("PUT", presign.uploadUrl);
        for (const [k, v] of Object.entries(presign.headers)) {
          if (k.toLowerCase() === "content-type") {
            xhr.setRequestHeader(k, v);
          }
        }
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            setState((s) => ({ ...s, progress: (e.loaded / e.total) * 100 }));
          }
        };
        xhr.onload = () =>
          xhr.status >= 200 && xhr.status < 300
            ? resolve()
            : reject(new Error(`Upload failed (${xhr.status})`));
        xhr.onerror = () => reject(new Error("Network error during upload"));
        xhr.send(file);
      });

      setState({
        status: "done",
        progress: 100,
        key: presign.key,
        publicUrl: presign.publicUrl,
        fileName: file.name,
      });
      onUploaded?.(presign.key, presign.publicUrl);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Upload failed";
      setState({ status: "error", progress: 0, error: message });
      toast.error(message);
    }
  }

  const isPdf =
    state.fileName?.toLowerCase().endsWith(".pdf") ||
    previewUrl?.toLowerCase().includes(".pdf");
  const isImagePreview = Boolean(previewUrl && !isPdf);

  return (
    <div className={cn("space-y-2", className)}>
      {label && (
        <label htmlFor={name} className="text-sm font-medium">
          {label}
        </label>
      )}
      <input type="hidden" name={name} value={state.key ?? ""} readOnly />
      <input
        ref={inputRef}
        type="file"
        accept={limits.accept}
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
          e.target.value = "";
        }}
      />

      {state.status === "idle" || state.status === "error" ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={cn(
            "flex w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed p-5 text-sm transition sm:p-6",
            state.status === "error"
              ? "border-destructive/60 text-destructive hover:border-destructive"
              : "text-muted-foreground hover:border-primary hover:text-foreground",
          )}
        >
          <span className="flex items-center gap-2">
            <Upload className="size-4 shrink-0" />
            <span className="text-center">
              Click to upload {kind === "payment" ? "payment screenshot" : kind}
            </span>
          </span>
          <span className="text-xs opacity-80">Max {limits.label}</span>
          {state.status === "error" && state.error && (
            <span className="mt-1 block max-w-xs text-center text-xs">
              {state.error}
            </span>
          )}
        </button>
      ) : (
        <div className="flex items-center gap-2 rounded-lg border p-2.5 text-sm sm:gap-3 sm:p-3">
          <FileImage className="size-5 shrink-0 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <p className="line-clamp-1 font-medium">
              {state.fileName ?? "Uploaded"}
            </p>
            {state.status === "uploading" ? (
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-primary transition-all"
                  style={{ width: `${state.progress}%` }}
                />
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">Uploaded</p>
            )}
          </div>
          {state.status === "done" && (
            <div className="flex shrink-0 items-center gap-0.5">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-9"
                onClick={openPreview}
                aria-label="Preview uploaded file"
                title="Preview"
              >
                <Eye className="size-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-9"
                aria-label="Remove upload"
                onClick={() => {
                  setState({ status: "idle", progress: 0 });
                }}
              >
                <X className="size-4" />
              </Button>
            </div>
          )}
        </div>
      )}

      {helperText && (
        <p className="text-xs text-muted-foreground">{helperText}</p>
      )}

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-[min(100vw-1.5rem,42rem)] gap-3 p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle className="text-base">
              {state.fileName ?? "Preview"}
            </DialogTitle>
          </DialogHeader>
          {previewUrl ? (
            isImagePreview ? (
              // eslint-disable-next-line @next/next/no-img-element -- user-uploaded R2 URL
              <img
                src={previewUrl}
                alt={state.fileName ?? "Uploaded file"}
                className="max-h-[min(70dvh,32rem)] w-full rounded-lg object-contain"
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  Open file in a new tab
                </a>
              </p>
            )
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}