import React, { useState, useEffect, useCallback, useRef } from "react";
import { safeReadJson, safeWriteJson } from "../utils/storageUtils";

const GITHUB_API_BASE = (import.meta.env.VITE_GITHUB_API_BASE_URL || "https://api.github.com").replace(/\/+$/, "");

export const GITHUB_CACHE_TTL_MS = 60 * 60 * 1000; // 60 minutes
const GITHUB_CACHE_PREFIX = "nextoffer_github_cache_";
const GITHUB_COOLDOWN_KEY = "nextoffer_github_cooldown_until";
const DEFAULT_RATE_LIMIT_COOLDOWN_MS = 60 * 1000;
const MAX_COOLDOWN_MS = 15 * 60 * 1000;

// In-memory cache paired with per-username localStorage persistence
const githubCache = new Map();

export function clearGitHubCache() {
  githubCache.clear();
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.removeItem(GITHUB_COOLDOWN_KEY);
      for (let i = window.localStorage.length - 1; i >= 0; i -= 1) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith(GITHUB_CACHE_PREFIX)) {
          window.localStorage.removeItem(key);
        }
      }
    }
  } catch {
    /* ignore storage cleanup failures */
  }
}

export function extractGitHubUsername(input) {
  if (!input || typeof input !== "string") return "";
  const raw = input.trim();
  if (!raw) return "";

  if (/^https?:\/\//i.test(raw) && !/^https?:\/\/(www\.)?github\.com\//i.test(raw)) {
    return "";
  }

  let clean = raw.replace(/^https?:\/\/(www\.)?github\.com\//i, "");
  clean = clean.replace(/^github\.com\//i, "");
  clean = clean.replace(/^@/, "");
  clean = clean.replace(/[?#].*$/, "");
  clean = clean.replace(/\/.*$/, "");
  return clean.trim();
}

export function isValidGitHubUsername(username) {
  if (!username) return false;
  return /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/.test(username);
}

function getCacheStorageKey(username) {
  return `${GITHUB_CACHE_PREFIX}${String(username || "").toLowerCase()}`;
}

function readCachedGitHubEntry(username) {
  if (!username) return null;
  const cacheKey = username.toLowerCase();
  const mem = githubCache.get(cacheKey);
  if (mem && mem.data) return mem;

  const stored = safeReadJson(getCacheStorageKey(cacheKey), null);
  if (stored && stored.data && typeof stored.fetchedAt === "number") {
    githubCache.set(cacheKey, stored);
    return stored;
  }
  return null;
}

function writeCachedGitHubEntry(username, payload) {
  if (!username || !payload) return;
  const cacheKey = username.toLowerCase();
  const entry = {
    data: payload,
    fetchedAt: Date.now()
  };
  githubCache.set(cacheKey, entry);
  safeWriteJson(getCacheStorageKey(cacheKey), entry);
}

function readCooldownUntil() {
  try {
    if (typeof window === "undefined" || !window.localStorage) return 0;
    const raw = Number(window.localStorage.getItem(GITHUB_COOLDOWN_KEY) || 0);
    return Number.isFinite(raw) ? raw : 0;
  } catch {
    return 0;
  }
}

function writeCooldownUntil(timestampMs) {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(GITHUB_COOLDOWN_KEY, String(timestampMs));
    }
  } catch {
    /* ignore */
  }
}

function formatSyncTime(timestampMs) {
  if (!timestampMs) return "";
  try {
    return new Date(timestampMs).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return "";
  }
}

function parseRateLimitInfo(response) {
  const getHeader = (name) => {
    try {
      return response?.headers?.get ? response.headers.get(name) : null;
    } catch {
      return null;
    }
  };

  const remaining = getHeader("x-ratelimit-remaining");
  const resetHeader = getHeader("x-ratelimit-reset");
  const retryAfter = getHeader("retry-after");

  const isRateLimited =
    response.status === 429 ||
    (response.status === 403 && (remaining === "0" || Boolean(retryAfter)));

  let cooldownMs = DEFAULT_RATE_LIMIT_COOLDOWN_MS;
  if (retryAfter && !Number.isNaN(Number(retryAfter))) {
    cooldownMs = Math.min(MAX_COOLDOWN_MS, Math.max(10_000, Number(retryAfter) * 1000));
  } else if (resetHeader && !Number.isNaN(Number(resetHeader))) {
    const resetDiff = Number(resetHeader) * 1000 - Date.now();
    if (resetDiff > 0) {
      cooldownMs = Math.min(MAX_COOLDOWN_MS, Math.max(10_000, resetDiff));
    }
  }

  return {
    isRateLimited,
    hasRateLimitHeaders: remaining !== null || retryAfter !== null || resetHeader !== null,
    cooldownMs
  };
}

export default function GitHubStatsFetcher({ githubUrl, onSyncWithProfile }) {
  const [data, setData] = useState(null);
  const [lastSyncedAt, setLastSyncedAt] = useState(0);
  const [loading, setLoading] = useState(false);
  const [warning, setWarning] = useState("");
  const [cooldownSeconds, setCooldownSeconds] = useState(() => {
    const remainingMs = readCooldownUntil() - Date.now();
    return remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0;
  });

  const inFlightRef = useRef(false);
  const rawInput = String(githubUrl || "").trim();
  const username = extractGitHubUsername(rawInput);

  useEffect(() => {
    if (cooldownSeconds <= 0) return undefined;
    const timer = setInterval(() => {
      const remainingMs = readCooldownUntil() - Date.now();
      if (remainingMs <= 0) {
        setCooldownSeconds(0);
      } else {
        setCooldownSeconds(Math.ceil(remainingMs / 1000));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSeconds]);

  const startCooldown = useCallback((durationMs) => {
    const until = Date.now() + durationMs;
    writeCooldownUntil(until);
    setCooldownSeconds(Math.max(1, Math.ceil(durationMs / 1000)));
  }, []);

  const fetchGitHubStats = useCallback(
    async (userToFetch, forceRefresh = false, signal) => {
      if (!rawInput) {
        setData(null);
        setLastSyncedAt(0);
        setWarning("");
        setLoading(false);
        return;
      }

      if (!userToFetch || !isValidGitHubUsername(userToFetch)) {
        setData(null);
        setLastSyncedAt(0);
        setLoading(false);
        setWarning(
          !userToFetch
            ? "Please enter a valid GitHub profile URL (e.g. github.com/username)."
            : `"${userToFetch}" is not a valid GitHub username.`
        );
        return;
      }

      const cached = readCachedGitHubEntry(userToFetch);
      const cacheIsFresh =
        cached && Date.now() - cached.fetchedAt < GITHUB_CACHE_TTL_MS;

      // Serve valid 60-minute cache automatically without unnecessary API calls
      if (!forceRefresh && cacheIsFresh) {
        setData(cached.data);
        setLastSyncedAt(cached.fetchedAt);
        setWarning("");
        setLoading(false);
        return;
      }

      // Guard against duplicate in-flight calls and active rate-limit cooldowns
      if (inFlightRef.current) return;
      const activeCooldownMs = readCooldownUntil() - Date.now();
      if (activeCooldownMs > 0) {
        setCooldownSeconds(Math.ceil(activeCooldownMs / 1000));
        if (cached) {
          setData(cached.data);
          setLastSyncedAt(cached.fetchedAt);
          setWarning(
            `GitHub API cooldown active (${Math.ceil(activeCooldownMs / 1000)}s). Showing cached data.`
          );
        } else {
          setWarning(
            `GitHub API rate limit reached. Retry in ${Math.ceil(activeCooldownMs / 1000)}s or view profile directly on GitHub.`
          );
        }
        return;
      }

      inFlightRef.current = true;
      setLoading(true);
      setWarning("");

      try {
        const userRes = await fetch(
          `${GITHUB_API_BASE}/users/${encodeURIComponent(userToFetch)}`,
          { signal }
        );

        if (!userRes.ok) {
          if (userRes.status === 404) {
            throw new Error(`GitHub user "${userToFetch}" was not found.`);
          }

          if (userRes.status === 403 || userRes.status === 429) {
            const rateInfo = parseRateLimitInfo(userRes);
            let bodyMsg = "";
            try {
              const errJson = await userRes.json();
              bodyMsg = String(errJson?.message || "").toLowerCase();
            } catch {
              bodyMsg = "";
            }

            if (
              rateInfo.isRateLimited ||
              bodyMsg.includes("rate limit") ||
              (!rateInfo.hasRateLimitHeaders && !bodyMsg)
            ) {
              startCooldown(rateInfo.cooldownMs);
              throw new Error(
                "GitHub API rate limit reached. Please wait briefly before retrying."
              );
            }

            throw new Error(
              "GitHub API access is temporarily unavailable (HTTP 403)."
            );
          }

          throw new Error(`GitHub API returned status ${userRes.status}.`);
        }

        const json = await userRes.json();

        // Read top languages from a single repository list response (never N per-repo calls)
        let repos = [];
        let topLanguages = [];
        try {
          const reposRes = await fetch(
            `${GITHUB_API_BASE}/users/${encodeURIComponent(userToFetch)}/repos?sort=updated&per_page=10`,
            { signal }
          );
          if (reposRes.ok) {
            const reposJson = await reposRes.json();
            if (Array.isArray(reposJson)) {
              const langCounts = {};
              for (const repo of reposJson) {
                if (repo.language) {
                  langCounts[repo.language] = (langCounts[repo.language] || 0) + 1;
                }
              }
              topLanguages = Object.entries(langCounts)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 5)
                .map(([lang]) => lang);

              repos = reposJson.slice(0, 3).map((repo) => ({
                id: repo.id,
                name: repo.name,
                htmlUrl: repo.html_url,
                language: repo.language || "",
                stars: repo.stargazers_count || 0
              }));
            }
          }
        } catch (repoErr) {
          if (repoErr?.name === "AbortError") throw repoErr;
        }

        const payload = {
          login: json.login,
          name: json.name || json.login,
          avatarUrl: json.avatar_url || "",
          bio: json.bio || "",
          publicRepos: typeof json.public_repos === "number" ? json.public_repos : 0,
          followers: typeof json.followers === "number" ? json.followers : 0,
          following: typeof json.following === "number" ? json.following : 0,
          profileUrl: json.html_url || `https://github.com/${json.login}`,
          repos,
          topLanguages
        };

        writeCachedGitHubEntry(userToFetch, payload);
        setData(payload);
        setLastSyncedAt(Date.now());
      } catch (err) {
        if (err?.name === "AbortError") return;
        const fallback = readCachedGitHubEntry(userToFetch);
        const msg = err?.message || "Unable to fetch GitHub profile right now.";

        if (fallback && !msg.includes("was not found")) {
          setData(fallback.data);
          setLastSyncedAt(fallback.fetchedAt);
          setWarning(`${msg} Showing cached GitHub data.`);
        } else {
          setData(null);
          setWarning(msg);
        }
      } finally {
        inFlightRef.current = false;
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [rawInput, startCooldown]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchGitHubStats(username, false, controller.signal);
    return () => {
      controller.abort();
      inFlightRef.current = false;
    };
  }, [username, fetchGitHubStats]);

  if (!rawInput) {
    return (
      <div className="github-empty-state">
        <p style={{ margin: 0, fontWeight: 600, color: "var(--text-main)" }}>
          No GitHub profile linked yet
        </p>
        <p style={{ margin: "4px 0 0", fontSize: "12.5px", color: "var(--text-muted)" }}>
          Add your GitHub URL or username in Edit Profile to display repositories, followers, and languages.
        </p>
      </div>
    );
  }

  const profileExternalUrl = username
    ? `https://github.com/${encodeURIComponent(username)}`
    : "https://github.com";

  return (
    <div
      style={{
        marginTop: "14px",
        background: "var(--bg-surface-elevated)",
        border: "1px solid var(--border-main)",
        borderRadius: "var(--radius-md)",
        padding: "16px"
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "12px",
          gap: "8px",
          flexWrap: "wrap"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <span style={{ fontSize: "18px" }} aria-hidden="true">🐙</span>
          <div>
            <strong style={{ fontSize: "13.5px", color: "var(--text-main)", display: "block" }}>
              GitHub Activity {username ? `(@${username})` : ""}
            </strong>
            {lastSyncedAt > 0 && (
              <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                Last synced: {formatSyncTime(lastSyncedAt)}
              </span>
            )}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          {username && isValidGitHubUsername(username) && (
            <a
              href={profileExternalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary-dark"
              style={{ fontSize: "12px", padding: "5px 10px", textDecoration: "none" }}
            >
              View GitHub Profile ↗
            </a>
          )}
          <button
            type="button"
            onClick={() => fetchGitHubStats(username, true)}
            disabled={loading || cooldownSeconds > 0 || !username}
            className="view-code-btn"
            style={{ fontSize: "12px", padding: "5px 10px" }}
          >
            {loading
              ? "Loading..."
              : cooldownSeconds > 0
              ? `Wait ${cooldownSeconds}s`
              : "Refresh ↺"}
          </button>
        </div>
      </div>

      {/* Loading state */}
      {loading && (
        <div
          role="status"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            padding: "12px 0",
            color: "var(--text-muted)",
            fontSize: "13px"
          }}
        >
          <div className="github-spinner" />
          <span>Fetching GitHub profile and repositories...</span>
        </div>
      )}

      {/* Compact warning banner (shown cleanly above cached data or standalone) */}
      {!loading && warning && (
        <div role="alert" className="github-warning-box">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", flexWrap: "wrap" }}>
            <span>⚠️ {warning}</span>
            <button
              type="button"
              onClick={() => fetchGitHubStats(username, true)}
              disabled={loading || cooldownSeconds > 0 || !username}
              className="btn-secondary-dark"
              style={{ fontSize: "11.5px", padding: "4px 10px" }}
            >
              {cooldownSeconds > 0 ? `Retry in ${cooldownSeconds}s` : "Retry GitHub Fetch"}
            </button>
          </div>
        </div>
      )}

      {/* Loaded or Cached state */}
      {!loading && data && (
        <div style={{ marginTop: warning ? "12px" : 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px", marginBottom: "14px" }}>
            {data.avatarUrl ? (
              <img
                src={data.avatarUrl}
                alt={`${data.login} avatar`}
                style={{
                  width: "50px",
                  height: "50px",
                  borderRadius: "50%",
                  border: "2px solid var(--primary)",
                  objectFit: "cover"
                }}
              />
            ) : (
              <div className="github-fallback-avatar">
                {data.login.slice(0, 2).toUpperCase()}
              </div>
            )}

            <div style={{ minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <a
                  href={data.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ fontWeight: 700, fontSize: "14.5px", color: "var(--cyan)" }}
                >
                  {data.name} (@{data.login}) ↗
                </a>
                <span className="status-badge-accepted" style={{ fontSize: "10px", padding: "1px 6px" }}>
                  {warning ? "Cached" : "Connected"}
                </span>
              </div>
              {data.bio && (
                <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: "4px 0 0" }}>
                  {data.bio}
                </p>
              )}
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "8px",
              textAlign: "center",
              background: "var(--bg-app)",
              padding: "10px",
              borderRadius: "8px",
              border: "1px solid var(--border-main)"
            }}
          >
            <div>
              <strong style={{ display: "block", color: "var(--text-main)", fontSize: "15px" }}>
                {data.publicRepos}
              </strong>
              <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Public Repos</span>
            </div>
            <div>
              <strong style={{ display: "block", color: "var(--text-main)", fontSize: "15px" }}>
                {data.followers}
              </strong>
              <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Followers</span>
            </div>
            <div>
              <strong style={{ display: "block", color: "var(--text-main)", fontSize: "15px" }}>
                {data.following}
              </strong>
              <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Following</span>
            </div>
          </div>

          {data.topLanguages?.length > 0 && (
            <div style={{ marginTop: "12px", display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
              <span style={{ fontSize: "11.5px", color: "var(--text-muted)", fontWeight: 600 }}>
                Top Languages:
              </span>
              {data.topLanguages.map((lang) => (
                <span key={lang} className="tag-pill" style={{ fontSize: "11px" }}>
                  {lang}
                </span>
              ))}
            </div>
          )}

          {data.repos?.length > 0 ? (
            <div style={{ marginTop: "12px" }}>
              <div style={{ fontSize: "11.5px", fontWeight: 600, color: "var(--text-muted)", marginBottom: "6px" }}>
                Recent Public Repositories:
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                {data.repos.map((repo) => (
                  <a
                    key={repo.id}
                    href={repo.htmlUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="github-repo-row"
                  >
                    <span style={{ fontWeight: 600, color: "var(--text-main)" }}>{repo.name}</span>
                    <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                      {repo.language ? `${repo.language} · ` : ""}★ {repo.stars} ↗
                    </span>
                  </a>
                ))}
              </div>
            </div>
          ) : (
            <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "10px", marginBottom: 0 }}>
              No public repositories found for this account.
            </p>
          )}

          {onSyncWithProfile && (data.bio || data.avatarUrl) && (
            <div style={{ marginTop: "12px", display: "flex", justifyContent: "flex-end" }}>
              <button
                type="button"
                onClick={() => onSyncWithProfile(data)}
                className="btn-secondary-dark"
                style={{ fontSize: "12px", padding: "6px 12px" }}
              >
                Sync GitHub Bio & Avatar
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
