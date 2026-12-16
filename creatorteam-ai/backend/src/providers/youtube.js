// YouTube Data API v3 + YouTube Analytics API v2 with OAuth 2.0. The refresh
// token is stored encrypted on the backend and never sent to the phone.
import { ApiError } from "../errors.js";
import { decrypt, encrypt } from "../crypto.js";
import { HttpError, httpJson } from "./http.js";

export const SCOPES = {
  read: [
    "https://www.googleapis.com/auth/youtube.readonly",
    "https://www.googleapis.com/auth/yt-analytics.readonly",
  ],
  write: ["https://www.googleapis.com/auth/youtube.force-ssl"],
};

export class YouTube {
  constructor(db, config) {
    this.db = db;
    this.config = config;
  }

  get oauthConfigured() {
    return !!(this.config.google.clientId && this.config.google.clientSecret);
  }

  tokenRow() {
    return this.db.prepare("SELECT * FROM google_tokens WHERE id = 1").get() ?? null;
  }

  status() {
    const row = this.tokenRow();
    const scopes = row ? row.scopes.split(" ") : [];
    return {
      oauthConfigured: this.oauthConfigured,
      connected: !!row,
      channelId: row?.channel_id ?? null,
      channelTitle: row?.channel_title ?? null,
      connectedAt: row?.connected_at ?? null,
      writeAccess: SCOPES.write.every((s) => scopes.includes(s)),
    };
  }

  authUrl({ state, codeChallenge, scopes }) {
    const p = new URLSearchParams({
      client_id: this.config.google.clientId,
      redirect_uri: this.config.google.redirectUri,
      response_type: "code",
      scope: scopes.join(" "),
      access_type: "offline",
      prompt: "consent",
      include_granted_scopes: "true",
      state,
      code_challenge: codeChallenge,
      code_challenge_method: "S256",
    });
    return `${this.config.google.authUrl}?${p}`;
  }

  async exchangeCode(code, codeVerifier) {
    const tok = await httpJson(this.config.google.tokenUrl, {
      method: "POST",
      form: {
        code,
        client_id: this.config.google.clientId,
        client_secret: this.config.google.clientSecret,
        redirect_uri: this.config.google.redirectUri,
        grant_type: "authorization_code",
        code_verifier: codeVerifier,
      },
    });
    const existing = this.tokenRow();
    let refresh = tok.refresh_token;
    if (!refresh && existing?.encrypted_refresh_token) {
      refresh = decrypt(this.config.encryptionKey, existing.encrypted_refresh_token);
    }
    if (!refresh) {
      throw new ApiError(400, "no_refresh_token", "Google did not return a refresh token. Remove CreatorTeam AI from your Google account's third-party access and connect again.");
    }
    const key = this.config.encryptionKey;
    this.db.prepare(
      `INSERT INTO google_tokens (id, encrypted_refresh_token, encrypted_access_token, access_expires_at, scopes, connected_at)
       VALUES (1, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET encrypted_refresh_token = excluded.encrypted_refresh_token,
         encrypted_access_token = excluded.encrypted_access_token, access_expires_at = excluded.access_expires_at,
         scopes = excluded.scopes, connected_at = excluded.connected_at`,
    ).run(
      encrypt(key, refresh),
      encrypt(key, tok.access_token),
      Date.now() + (tok.expires_in ?? 3600) * 1000,
      tok.scope ?? SCOPES.read.join(" "),
      Date.now(),
    );
    // Remember which channel was connected, for the status screen.
    try {
      const ch = await this.channel();
      this.db.prepare("UPDATE google_tokens SET channel_id = ?, channel_title = ? WHERE id = 1").run(ch.id, ch.title);
    } catch {
      /* the account may have no channel yet; the status screen will say so */
    }
  }

  async accessToken() {
    const row = this.tokenRow();
    if (!row) throw new ApiError(409, "youtube_not_connected", "Connect your YouTube channel first.");
    const key = this.config.encryptionKey;
    if (row.encrypted_access_token && row.access_expires_at - 60_000 > Date.now()) {
      return decrypt(key, row.encrypted_access_token);
    }
    let tok;
    try {
      tok = await httpJson(this.config.google.tokenUrl, {
        method: "POST",
        form: {
          client_id: this.config.google.clientId,
          client_secret: this.config.google.clientSecret,
          refresh_token: decrypt(key, row.encrypted_refresh_token),
          grant_type: "refresh_token",
        },
      });
    } catch (e) {
      if (e instanceof HttpError && (e.status === 400 || e.status === 401)) {
        this.db.prepare("DELETE FROM google_tokens WHERE id = 1").run();
        throw new ApiError(409, "youtube_not_connected", "YouTube access expired or was revoked. Connect your channel again.");
      }
      throw e;
    }
    this.db.prepare("UPDATE google_tokens SET encrypted_access_token = ?, access_expires_at = ? WHERE id = 1").run(
      encrypt(key, tok.access_token),
      Date.now() + (tok.expires_in ?? 3600) * 1000,
    );
    return tok.access_token;
  }

  async disconnect() {
    const row = this.tokenRow();
    if (!row) return;
    try {
      const refresh = decrypt(this.config.encryptionKey, row.encrypted_refresh_token);
      await httpJson(this.config.google.revokeUrl, { method: "POST", form: { token: refresh } });
    } catch {
      /* already revoked or unreachable; delete locally anyway */
    }
    this.db.prepare("DELETE FROM google_tokens WHERE id = 1").run();
  }

  async api(base, path, params = {}, init = {}) {
    const token = await this.accessToken();
    const qs = new URLSearchParams(params);
    try {
      return await httpJson(`${base}${path}${qs.size ? `?${qs}` : ""}`, {
        ...init,
        headers: { authorization: `Bearer ${token}`, ...(init.headers ?? {}) },
      });
    } catch (e) {
      if (e instanceof HttpError) {
        const reason = e.body?.error?.errors?.[0]?.reason ?? e.body?.error?.status ?? "";
        if (e.status === 403 && /insufficient|PERMISSION_DENIED|forbidden/i.test(`${reason} ${e.message}`)) {
          throw new ApiError(403, "youtube_permission_needed", `YouTube needs more permission for this: ${e.message}`);
        }
        if (e.status === 403 && /quota/i.test(`${reason} ${e.message}`)) {
          throw new ApiError(429, "youtube_quota", "The daily YouTube API quota is used up. It resets at midnight Pacific time.");
        }
        throw new ApiError(e.status === 404 ? 404 : 502, "youtube_error", `YouTube: ${e.message}`);
      }
      throw e;
    }
  }

  data(path, params, init) {
    return this.api(this.config.google.youtubeApi, path, params, init);
  }

  upload(path, params, init) {
    return this.api(this.config.google.uploadApi, path, params, init);
  }

  analytics(params) {
    return this.api(this.config.google.analyticsApi, "/reports", { ids: "channel==MINE", ...params });
  }

  async channel() {
    const res = await this.data("/channels", { part: "snippet,statistics,contentDetails", mine: "true" });
    const c = res.items?.[0];
    if (!c) throw new ApiError(404, "no_channel", "This Google account has no YouTube channel.");
    return {
      id: c.id,
      title: c.snippet?.title,
      description: c.snippet?.description ?? "",
      customUrl: c.snippet?.customUrl ?? null,
      publishedAt: c.snippet?.publishedAt ?? null,
      thumbnailUrl: c.snippet?.thumbnails?.high?.url ?? c.snippet?.thumbnails?.default?.url ?? null,
      subscriberCount: c.statistics?.hiddenSubscriberCount ? null : Number(c.statistics?.subscriberCount ?? 0),
      viewCount: Number(c.statistics?.viewCount ?? 0),
      videoCount: Number(c.statistics?.videoCount ?? 0),
      uploadsPlaylistId: c.contentDetails?.relatedPlaylists?.uploads ?? null,
    };
  }

  async videosByIds(ids) {
    const out = [];
    for (let i = 0; i < ids.length; i += 50) {
      const res = await this.data("/videos", { part: "snippet,statistics,contentDetails,status", id: ids.slice(i, i + 50).join(",") });
      for (const v of res.items ?? []) out.push(mapVideo(v));
    }
    return out;
  }

  async recentVideos(limit = 50) {
    const ch = await this.channel();
    if (!ch.uploadsPlaylistId) return [];
    const ids = [];
    let pageToken;
    while (ids.length < limit) {
      const res = await this.data("/playlistItems", {
        part: "contentDetails",
        playlistId: ch.uploadsPlaylistId,
        maxResults: String(Math.min(50, limit - ids.length)),
        ...(pageToken ? { pageToken } : {}),
      });
      for (const it of res.items ?? []) ids.push(it.contentDetails.videoId);
      pageToken = res.nextPageToken;
      if (!pageToken) break;
    }
    const videos = await this.videosByIds(ids);
    videos.sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
    return videos;
  }

  async updateVideo(videoId, { title, description, tags }) {
    const res = await this.data("/videos", { part: "snippet", id: videoId });
    const current = res.items?.[0];
    if (!current) throw new ApiError(404, "not_found", "That video was not found on your channel.");
    const snippet = {
      title: title ?? current.snippet.title,
      description: description ?? current.snippet.description,
      categoryId: current.snippet.categoryId,
      tags: tags ?? current.snippet.tags ?? [],
      defaultLanguage: current.snippet.defaultLanguage,
    };
    if (!snippet.defaultLanguage) delete snippet.defaultLanguage;
    const updated = await this.data("/videos", { part: "snippet" }, { method: "PUT", body: { id: videoId, snippet } });
    return { id: updated.id, title: updated.snippet?.title };
  }

  /** Sets a custom thumbnail (PNG or JPEG, at most 2 MB) on one of the channel's videos. */
  async setThumbnail(videoId, buffer, contentType) {
    try {
      const res = await this.upload("/thumbnails/set", { videoId, uploadType: "media" }, {
        method: "POST",
        raw: { body: buffer, contentType },
      });
      const t = res?.items?.[0] ?? {};
      return { ok: true, thumbnailUrl: t.maxres?.url ?? t.high?.url ?? t.medium?.url ?? t.default?.url ?? null };
    } catch (e) {
      if (e instanceof ApiError && e.code === "youtube_permission_needed" && this.status().writeAccess) {
        throw new ApiError(403, "youtube_thumbnail_not_allowed",
          "YouTube did not allow a custom thumbnail on this channel. Custom thumbnails need a verified channel (youtube.com/verify) in good standing.");
      }
      throw e;
    }
  }
}

/** Turns an Analytics API report into an array of plain objects. */
export function rowsToObjects(report) {
  const headers = (report.columnHeaders ?? []).map((h) => h.name);
  return (report.rows ?? []).map((row) => Object.fromEntries(headers.map((h, i) => [h, row[i]])));
}

export function parseIsoDuration(iso) {
  const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso ?? "");
  if (!m) return null;
  return (+(m[1] ?? 0)) * 86400 + (+(m[2] ?? 0)) * 3600 + (+(m[3] ?? 0)) * 60 + (+(m[4] ?? 0));
}

function mapVideo(v) {
  return {
    id: v.id,
    title: v.snippet?.title ?? "",
    description: v.snippet?.description ?? "",
    publishedAt: v.snippet?.publishedAt ?? null,
    thumbnailUrl: v.snippet?.thumbnails?.medium?.url ?? v.snippet?.thumbnails?.default?.url ?? null,
    tags: v.snippet?.tags ?? [],
    durationSec: parseIsoDuration(v.contentDetails?.duration),
    privacyStatus: v.status?.privacyStatus ?? null,
    views: Number(v.statistics?.viewCount ?? 0),
    likes: v.statistics?.likeCount !== undefined ? Number(v.statistics.likeCount) : null,
    comments: v.statistics?.commentCount !== undefined ? Number(v.statistics.commentCount) : null,
  };
}
