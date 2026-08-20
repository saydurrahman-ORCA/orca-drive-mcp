const APPS_SCRIPT_URL = process.env.APPS_SCRIPT_URL;

export const DEFAULT_FOLDER_ID = process.env.DRIVE_FOLDER_ID;

export interface FileEntry {
  id: string;
  name: string;
  mimeType: string;
  size?: number;
  modifiedTime?: string;
  url?: string;
  description?: string;
}

interface AppsScriptResponse {
  ok: boolean;
  data?: unknown;
  error?: string;
}

async function callAppsScript(params: Record<string, string>): Promise<unknown> {
  if (!APPS_SCRIPT_URL) {
    throw new Error(
      "APPS_SCRIPT_URL is not configured. Deploy the Apps Script web app and set its /exec URL as APPS_SCRIPT_URL."
    );
  }

  const url = new URL(APPS_SCRIPT_URL);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      url.searchParams.set(key, value);
    }
  }

  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new Error(`Apps Script responded with HTTP ${res.status}`);
  }

  const body = (await res.json()) as AppsScriptResponse;
  if (!body.ok) {
    throw new Error(body.error || "Apps Script error");
  }
  return body.data;
}

export interface ListFilesOptions {
  folderId?: string;
  pageSize?: number;
}

export async function listFiles(options: ListFilesOptions = {}): Promise<FileEntry[]> {
  const data = await callAppsScript({
    action: "list",
    folderId: options.folderId || DEFAULT_FOLDER_ID || "",
    pageSize: String(options.pageSize ?? 50),
  });
  return (data as FileEntry[]) ?? [];
}

export async function searchFiles(nameQuery: string, pageSize = 50): Promise<FileEntry[]> {
  const data = await callAppsScript({
    action: "search",
    name: nameQuery,
    pageSize: String(pageSize),
  });
  return (data as FileEntry[]) ?? [];
}

export async function getFile(fileId: string): Promise<FileEntry> {
  return (await callAppsScript({ action: "get", id: fileId })) as FileEntry;
}

export interface ReadFileResult {
  name: string;
  mimeType: string;
  content: string;
  truncated: boolean;
}

export async function readFile(fileId: string): Promise<ReadFileResult> {
  return (await callAppsScript({ action: "read", id: fileId })) as ReadFileResult;
}
