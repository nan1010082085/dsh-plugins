/**
 * dsh-vault-sync routes: the /api/dsh-vault-sync family.
 *
 *   GET  /api/dsh-vault-sync/status  生效配置 + 逐项目同步计划（只读）
 *   POST /api/dsh-vault-sync/sync    同步（body: { project } 或 { all: true }）
 *
 * HTTP 写入要求本机同源 JSON 请求：校验远端地址、Host、Origin，拒绝跨站。
 */
const API = {
  status: "/api/dsh-vault-sync/status",
  sync: "/api/dsh-vault-sync/sync",
};

/* ─────────────── loopback trust fence（与 mcp-sync 同口径） ─────────────── */

function isIPv4Loopback(v4) {
  const parts = v4.split(".");
  return parts.length === 4 && parts[0] === "127" && parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) <= 255);
}

function isLoopbackAddress(address) {
  if (address === undefined) return false;
  const n = address.toLowerCase();
  if (n === "::1") return true;
  if (n.startsWith("::ffff:")) return isIPv4Loopback(n.slice(7));
  return isIPv4Loopback(n);
}

export function isLoopbackRequest(req) {
  if (!isLoopbackAddress(req.socket?.remoteAddress)) return false;
  const host = req.headers.host;
  if (typeof host !== "string") return false;
  let hostUrl;
  try {
    hostUrl = new URL("http://" + host);
  } catch {
    return false;
  }
  const hn = hostUrl.hostname;
  if (hn !== "localhost" && hn !== "[::1]" && !isIPv4Loopback(hn)) return false;
  if (req.headers["sec-fetch-site"] === "cross-site") return false;
  const origin = req.headers.origin;
  if (origin === undefined) return true;
  try {
    return new URL(origin).host === hostUrl.host;
  } catch {
    return false;
  }
}

function writeJson(res, status, body) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "referrer-policy": "no-referrer" });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch (e) {
        reject(e);
      }
    });
    req.on("error", reject);
  });
}

/**
 * Build the route family. engine: { check(), apply(body), configInfo() } 均返回可序列化对象或抛错。
 */
export function makeRoutes(engine) {
  return [
    {
      path: API.status,
      handler: async (req, res) => {
        if (req.method !== "GET" || !isLoopbackRequest(req)) return writeJson(res, 403, { error: "本机同源请求 only" });
        try {
          writeJson(res, 200, await engine.status());
        } catch (e) {
          writeJson(res, 500, { error: e?.message || String(e) });
        }
      },
    },
    {
      path: API.sync,
      handler: async (req, res) => {
        if (req.method !== "POST" || !isLoopbackRequest(req)) return writeJson(res, 403, { error: "本机同源请求 only" });
        try {
          const body = await readBody(req);
          writeJson(res, 200, await engine.sync(body || {}));
        } catch (e) {
          const msg = e?.message || String(e);
          writeJson(res, /项目|all|范围/.test(msg) ? 400 : 500, { error: msg });
        }
      },
    },
  ];
}

export { API };
