# ORCA Drive MCP

A Model Context Protocol (MCP) server that exposes a Google Drive folder over
[Streamable HTTP](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports/streamable-http),
deployed as a Vercel serverless function.

It authenticates to Google Drive with a **service account** (server-to-server),
so no user OAuth flow is required.

## Tools

| Tool           | Description                                                        |
| -------------- | ------------------------------------------------------------------ |
| `list_files`   | List files in a folder (defaults to `DRIVE_FOLDER_ID`)             |
| `search_files` | Search files by name substring                                     |
| `get_file`     | Fetch metadata for a single file by ID                             |
| `read_file`    | Read text content of a file (JSON, CSV, TXT, etc.)                 |

## 1. Create a Google service account

The Drive API does **not** accept a Google email/password. It needs a service
account key instead.

1. Go to <https://console.cloud.google.com/> and create/select a project.
2. Enable the **Google Drive API** (`APIs & Services > Enable APIs and Services`).
3. Create a service account:
   `APIs & Services > Credentials > Create Credentials > Service account`.
4. Create a key for it: open the service account > **Keys > Add Key > Create new key**
   > select **JSON**. A file downloads containing `client_email` and `private_key`.
5. **Share your Drive folder** with the service account's email (the
   `client_email` value, e.g. `...@...iam.gserviceaccount.com`) as a *Viewer*.

## 2. Configure environment variables

Copy `.env.example` to `.env` (for local dev) and set the same variables in
Vercel (Project > Settings > Environment Variables):

| Variable                             | Description                                          |
| ------------------------------------ | ---------------------------------------------------- |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL`       | `client_email` from the downloaded JSON key          |
| `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` | `private_key` from the downloaded JSON key           |
| `DRIVE_FOLDER_ID`                    | Default folder ID to list (the shared folder)        |

For the private key, you can paste the value with its `\n` escapes, or as a real
multiline value — both are handled.

## 3. Run locally

```bash
npm install
vercel dev
```

Test with the MCP Inspector:

```bash
npx @modelcontextprotocol/inspector
```

Use transport **Streamable HTTP** and URL `http://localhost:3000/`.

## 4. Deploy to Vercel

```bash
vercel --prod
```

Your endpoint will be `https://<project>.vercel.app/`.

## 5. Connect a client

Claude Desktop (`claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "orca-drive": {
      "type": "http",
      "url": "https://<project>.vercel.app/"
    }
  }
}
```
