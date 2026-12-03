import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { FileText, FileImage, FileSpreadsheet, FileCode, File as FileIcon, Download, FolderOpen, Loader2 } from "lucide-react";
import apiClient from "@/lib/api";

interface UserFile {
  id: string;
  originalName: string;
  uniqueName: string;
  createdAt: string;
  messageId: string;
  sessionId: string;
  sessionTitle: string;
}

interface FilesResponse {
  files: UserFile[];
}

const fetchMyFiles = async (): Promise<UserFile[]> => {
  const res = await apiClient.get<FilesResponse>("/files/me");
  return res.data?.files ?? [];
};

const useMyFiles = () =>
  useQuery<UserFile[], Error>({
    queryKey: ["files", "me"],
    queryFn: fetchMyFiles,
    refetchOnWindowFocus: false,
    staleTime: 30 * 1000,
  });

const fileIconFor = (name: string) => {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (["pdf"].includes(ext)) return <FileText className="h-5 w-5 text-red-500" />;
  if (["png", "jpg", "jpeg", "gif", "webp", "bmp", "svg"].includes(ext))
    return <FileImage className="h-5 w-5 text-blue-500" />;
  if (["xls", "xlsx", "csv"].includes(ext))
    return <FileSpreadsheet className="h-5 w-5 text-emerald-600" />;
  if (["json", "js", "ts", "tsx", "py", "html", "css", "md"].includes(ext))
    return <FileCode className="h-5 w-5 text-purple-500" />;
  if (["doc", "docx", "txt"].includes(ext))
    return <FileText className="h-5 w-5 text-sky-500" />;
  return <FileIcon className="h-5 w-5 text-muted-foreground" />;
};

const extLabel = (name: string) => name.split(".").pop()?.toUpperCase() ?? "FILE";

const fmtDate = (iso: string) => {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return iso;
  }
};

const downloadHref = (uniqueName: string) =>
  `${apiClient.defaults.baseURL ?? ""}/files/download/${encodeURIComponent(uniqueName)}`;

export function DocumentsLibrary() {
  const { data: files = [], isLoading, isError, error } = useMyFiles();

  const grouped = useMemo(() => {
    const map = new Map<string, { sessionId: string; sessionTitle: string; files: UserFile[] }>();
    for (const f of files) {
      if (!map.has(f.sessionId)) {
        map.set(f.sessionId, { sessionId: f.sessionId, sessionTitle: f.sessionTitle, files: [] });
      }
      map.get(f.sessionId)!.files.push(f);
    }
    return Array.from(map.values());
  }, [files]);

  if (isLoading) {
    return (
      <Card className="border-border">
        <CardHeader>
          <CardTitle>Documents</CardTitle>
          <CardDescription>Every file you've ever attached to a chat.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-12 text-muted-foreground">
            <Loader2 className="h-5 w-5 mr-2 animate-spin" />
            Loading your documents...
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card className="border-border">
        <CardHeader>
          <CardTitle>Documents</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-red-500">
            Failed to load documents: {error?.message ?? "Unknown error"}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border">
      <CardHeader>
        <CardTitle>Documents</CardTitle>
        <CardDescription>
          Every file you've ever attached to a chat &mdash; grouped by project.
          {files.length > 0 && (
            <> &nbsp;·&nbsp; {files.length} file{files.length === 1 ? "" : "s"} across {grouped.length} project{grouped.length === 1 ? "" : "s"}.</>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {files.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <FolderOpen className="h-10 w-10 mx-auto mb-3 opacity-50" />
            <p className="text-sm">
              No documents yet. Attach a PDF, image, or text file in any chat and it
              will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {grouped.map((group) => (
              <div key={group.sessionId}>
                <div className="flex items-center mb-2 text-sm font-semibold text-muted-foreground">
                  <FolderOpen className="h-4 w-4 mr-2" />
                  {group.sessionTitle}
                  <Badge variant="outline" className="ml-2 text-xs">
                    {group.files.length}
                  </Badge>
                </div>
                <div className="space-y-2">
                  {group.files.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center justify-between p-3 rounded-lg border border-border bg-card/60 hover:bg-accent/30 transition-colors"
                    >
                      <div className="flex items-center min-w-0 flex-1">
                        {fileIconFor(f.originalName)}
                        <div className="ml-3 min-w-0">
                          <p className="font-medium text-sm truncate" title={f.originalName}>
                            {f.originalName}
                          </p>
                          <div className="flex items-center mt-1 gap-2">
                            <Badge variant="outline" className="text-xs">
                              {extLabel(f.originalName)}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {fmtDate(f.createdAt)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <a href={downloadHref(f.uniqueName)} target="_blank" rel="noreferrer">
                        <Button variant="ghost" size="sm" className="ml-2">
                          <Download className="h-4 w-4 mr-1" />
                          Download
                        </Button>
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
