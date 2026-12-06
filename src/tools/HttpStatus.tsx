"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

const CODES: [number, string, string][] = [
  [100, "Continue", "The server got the request headers; the client should send the body."],
  [101, "Switching Protocols", "The server is switching protocols, e.g. upgrading to WebSocket."],
  [103, "Early Hints", "Preload hints sent before the final response."],
  [200, "OK", "The request succeeded."],
  [201, "Created", "A new resource was created, usually after POST or PUT."],
  [202, "Accepted", "Accepted for processing, but not finished yet."],
  [204, "No Content", "Success, with nothing to send back."],
  [206, "Partial Content", "Part of a resource, for range requests like video seeking."],
  [301, "Moved Permanently", "The resource has a new permanent URL. Search engines update links."],
  [302, "Found", "Temporarily at another URL. Browsers may change POST to GET."],
  [303, "See Other", "Fetch the result from another URL with GET, typical after a form POST."],
  [304, "Not Modified", "Your cached copy is still valid."],
  [307, "Temporary Redirect", "Temporarily elsewhere; repeat the same method and body."],
  [308, "Permanent Redirect", "Permanently elsewhere; repeat the same method and body."],
  [400, "Bad Request", "The request is malformed, e.g. invalid JSON or missing fields."],
  [401, "Unauthorized", "Authentication is required or failed. Really means “unauthenticated”."],
  [402, "Payment Required", "Reserved; sometimes used for paywalls or quota limits."],
  [403, "Forbidden", "Authenticated, but not allowed to access this resource."],
  [404, "Not Found", "Nothing exists at this URL."],
  [405, "Method Not Allowed", "The URL exists but doesn’t support this HTTP method."],
  [406, "Not Acceptable", "Can’t produce a response matching the Accept headers."],
  [408, "Request Timeout", "The client took too long to send the request."],
  [409, "Conflict", "Conflicts with the current state, e.g. an edit collision or duplicate."],
  [410, "Gone", "Deliberately removed and won’t come back."],
  [411, "Length Required", "A Content-Length header is required."],
  [412, "Precondition Failed", "An If-Match / If-Unmodified-Since condition failed."],
  [413, "Content Too Large", "The request body is bigger than the server allows."],
  [414, "URI Too Long", "The URL is longer than the server will handle."],
  [415, "Unsupported Media Type", "The body’s Content-Type isn’t supported."],
  [416, "Range Not Satisfiable", "The requested byte range is outside the file."],
  [418, "I’m a teapot", "An April Fools’ joke from 1998 that stuck around."],
  [422, "Unprocessable Content", "Well-formed but semantically invalid, typical for validation errors."],
  [425, "Too Early", "The server won’t risk processing a replayable early request."],
  [426, "Upgrade Required", "Switch to a different protocol, e.g. TLS."],
  [428, "Precondition Required", "The request must be conditional to avoid lost updates."],
  [429, "Too Many Requests", "Rate limited. Check the Retry-After header."],
  [431, "Request Header Fields Too Large", "Headers (often cookies) are too big."],
  [451, "Unavailable For Legal Reasons", "Blocked for legal reasons, e.g. a court order."],
  [500, "Internal Server Error", "Something broke on the server. A generic catch-all."],
  [501, "Not Implemented", "The server doesn’t support this functionality."],
  [502, "Bad Gateway", "A proxy got an invalid response from the upstream server."],
  [503, "Service Unavailable", "Overloaded or down for maintenance. Often temporary."],
  [504, "Gateway Timeout", "A proxy didn’t get a response from upstream in time."],
  [505, "HTTP Version Not Supported", "The server doesn’t support this HTTP version."],
  [507, "Insufficient Storage", "The server can’t store what’s needed to complete the request."],
  [508, "Loop Detected", "The server found an infinite loop while processing."],
  [511, "Network Authentication Required", "Log in to the network first, e.g. a captive Wi-Fi portal."],
];

const GROUPS = [
  { d: 1, label: "1xx Informational", tone: "text-sky-600 dark:text-sky-400 bg-sky-500/10" },
  { d: 2, label: "2xx Success", tone: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10" },
  { d: 3, label: "3xx Redirection", tone: "text-violet-600 dark:text-violet-400 bg-violet-500/10" },
  { d: 4, label: "4xx Client error", tone: "text-amber-600 dark:text-amber-400 bg-amber-500/10" },
  { d: 5, label: "5xx Server error", tone: "text-rose-600 dark:text-rose-400 bg-rose-500/10" },
];

export default function HttpStatus() {
  const [q, setQ] = useState("");
  const [group, setGroup] = useState(0);
  const query = q.trim().toLowerCase();
  const list = CODES.filter(([c, n, d]) => (!group || Math.floor(c / 100) === group) && (!query || String(c).startsWith(query) || n.toLowerCase().includes(query) || d.toLowerCase().includes(query)));

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center gap-3 p-3">
        <div className="flex min-w-60 flex-1 items-center gap-2 rounded-lg border border-border px-3">
          <Search className="size-4 text-muted" />
          <input autoFocus className="h-10 flex-1 bg-transparent text-sm outline-none" placeholder="Search by code or meaning, e.g. 429 or “redirect”" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-1">
          <button onClick={() => setGroup(0)} className={cn("rounded-full px-3 py-1 text-xs", !group ? "bg-fg text-bg" : "text-muted hover:text-fg")}>All</button>
          {GROUPS.map((g) => <button key={g.d} onClick={() => setGroup(g.d)} className={cn("rounded-full px-3 py-1 text-xs", group === g.d ? g.tone : "text-muted hover:text-fg")}>{g.label.split(" ")[0]}</button>)}
        </div>
      </div>
      <div className="card divide-y divide-border overflow-hidden">
        {list.map(([c, n, d]) => {
          const g = GROUPS[Math.floor(c / 100) - 1];
          return (
            <div key={c} className="flex items-start gap-4 px-4 py-3">
              <span className={cn("rounded-lg px-2 py-1 font-mono text-sm font-semibold", g.tone)}>{c}</span>
              <div>
                <p className="font-medium">{n}</p>
                <p className="text-sm text-muted">{d}</p>
              </div>
            </div>
          );
        })}
        {!list.length && <p className="px-4 py-10 text-center text-sm text-muted">No status codes match “{q}”.</p>}
      </div>
    </div>
  );
}
