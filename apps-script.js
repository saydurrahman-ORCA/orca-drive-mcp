// ORCA Drive MCP — Google Apps Script backend
// Paste this into script.google.com, then deploy as a Web App
// (Execute as: Me  |  Who has access: Anyone).
// Copy the resulting /exec URL into APPS_SCRIPT_URL.

function doGet(e) {
  var p = (e && e.parameter) || {};
  var action = p.action || "list";

  var pageSize = parseInt(p.pageSize || "50", 10);
  if (isNaN(pageSize) || pageSize < 1) pageSize = 50;
  if (pageSize > 100) pageSize = 100;

  var out = { ok: true, data: null };

  try {
    if (action === "list") {
      var folderId = p.folderId || "";
      var files = [];
      var it = folderId
        ? DriveApp.getFolderById(folderId).getFiles()
        : DriveApp.getFiles();
      var count = 0;
      while (it.hasNext() && count < pageSize) {
        files.push(fileMeta(it.next()));
        count++;
      }
      out.data = files;
    } else if (action === "search") {
      var name = (p.name || "").replace(/"/g, "");
      var sfiles = [];
      var sit = DriveApp.searchFiles('title contains "' + name + '"');
      var scount = 0;
      while (sit.hasNext() && scount < pageSize) {
        sfiles.push(fileMeta(sit.next()));
        scount++;
      }
      out.data = sfiles;
    } else if (action === "get") {
      var f = DriveApp.getFileById(p.id || "");
      out.data = {
        id: f.getId(),
        name: f.getName(),
        mimeType: f.getMimeType(),
        size: f.getSize(),
        modifiedTime: f.getLastUpdated(),
        url: f.getUrl(),
        description: f.getDescription(),
      };
    } else if (action === "read") {
      var rf = DriveApp.getFileById(p.id || "");
      var mimeType = rf.getMimeType();
      var textTypes = [
        "text/",
        "application/json",
        "application/xml",
        "application/javascript",
        "application/csv",
        "image/svg+xml",
      ];
      var isText = textTypes.some(function (prefix) {
        return mimeType.indexOf(prefix) === 0;
      });
      if (!isText) {
        out.ok = false;
        out.error =
          'File "' +
          rf.getName() +
          '" is binary (' +
          mimeType +
          "). Use get to inspect metadata.";
      } else {
        var content = rf.getBlob().getDataAsString();
        out.data = {
          id: rf.getId(),
          name: rf.getName(),
          mimeType: mimeType,
          content: content.substring(0, 500000),
          truncated: content.length > 500000,
        };
      }
    } else {
      out.ok = false;
      out.error = "Unknown action: " + action;
    }
  } catch (err) {
    out.ok = false;
    out.error = String(err && err.message ? err.message : err);
  }

  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function fileMeta(f) {
  return {
    id: f.getId(),
    name: f.getName(),
    mimeType: f.getMimeType(),
    size: f.getSize(),
    modifiedTime: f.getLastUpdated(),
    url: f.getUrl(),
    description: f.getDescription(),
  };
}
