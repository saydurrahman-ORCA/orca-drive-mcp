import { google, drive_v3 } from "googleapis";

const SCOPES = ["https://www.googleapis.com/auth/drive.readonly"];

export const DEFAULT_FOLDER_ID = process.env.DRIVE_FOLDER_ID;

const FILE_FIELDS =
  "nextPageToken, files(id, name, mimeType, size, modifiedTime, createdTime, webViewLink, parents, description)";

export interface FileEntry {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  createdTime?: string;
  webViewLink?: string;
  parents?: string[];
  description?: string;
}

function getDrive(): drive_v3.Drive {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const rawKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY;

  if (!email || !rawKey) {
    throw new Error(
      "Google service account credentials are not configured. " +
        "Set GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY environment variables."
    );
  }

  const privateKey = rawKey.replace(/\\n/g, "\n");
  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: email,
      private_key: privateKey,
    },
    scopes: SCOPES,
  });
  return google.drive({ version: "v3", auth });
}

export interface ListFilesOptions {
  folderId?: string;
  query?: string;
  pageSize?: number;
}

export async function listFiles(options: ListFilesOptions = {}): Promise<FileEntry[]> {
  const drive = getDrive();
  const folderId = options.folderId || DEFAULT_FOLDER_ID;

  const conditions: string[] = ["trashed = false"];
  if (folderId) {
    conditions.push(`'${folderId}' in parents`);
  }
  if (options.query) {
    conditions.push(`(${options.query})`);
  }

  const res = await drive.files.list({
    q: conditions.join(" and "),
    pageSize: options.pageSize ?? 50,
    fields: FILE_FIELDS,
    supportsAllDrives: true,
    includeItemsFromAllDrives: true,
  });

  return (res.data.files || []) as FileEntry[];
}

export async function searchFiles(nameQuery: string, pageSize = 50): Promise<FileEntry[]> {
  return listFiles({
    query: `name contains '${nameQuery.replace(/'/g, "\\'")}'`,
    pageSize,
  });
}

export async function getFile(fileId: string): Promise<drive_v3.Schema$File> {
  const drive = getDrive();
  const res = await drive.files.get({
    fileId,
    fields:
      "id, name, mimeType, size, modifiedTime, createdTime, webViewLink, parents, description, owners, webContentLink",
    supportsAllDrives: true,
  });
  return res.data;
}

const TEXT_MIME_PREFIXES = [
  "text/",
  "application/json",
  "application/xml",
  "application/javascript",
  "application/x-httpd-php",
  "application/x-sh",
  "application/x-yaml",
  "application/yaml",
  "application/rtf",
  "application/csv",
  "application/x-ndjson",
  "image/svg+xml",
];

export interface ReadFileResult {
  name: string;
  mimeType: string;
  content: string;
  truncated: boolean;
}

export async function readFile(fileId: string): Promise<ReadFileResult> {
  const drive = getDrive();

  const meta = await drive.files.get({
    fileId,
    fields: "name, mimeType, size",
    supportsAllDrives: true,
  });

  const mimeType = meta.data.mimeType || "application/octet-stream";
  const isText = TEXT_MIME_PREFIXES.some((prefix) => mimeType.startsWith(prefix));

  if (!isText) {
    throw new Error(
      `File "${meta.data.name}" has binary MIME type "${mimeType}". Use get_file to inspect its metadata instead.`
    );
  }

  const res = await drive.files.get(
    { fileId, alt: "media", supportsAllDrives: true },
    { responseType: "arraybuffer" }
  );

  const buffer = Buffer.from(res.data as ArrayBuffer);
  const MAX_BYTES = 512 * 1024;
  const truncated = buffer.length > MAX_BYTES;

  return {
    name: meta.data.name || "",
    mimeType,
    content: buffer.subarray(0, MAX_BYTES).toString("utf8"),
    truncated,
  };
}
