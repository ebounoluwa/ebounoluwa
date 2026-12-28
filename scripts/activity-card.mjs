#!/usr/bin/env node

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS_DIR = path.join(ROOT, 'assets');

const USERNAME = (process.env.GITHUB_USERNAME || 'ebounoluwa').trim();
const WINDOW_DAYS = Number.parseInt(process.env.WINDOW_DAYS || '30', 10) > 0
  ? Number.parseInt(process.env.WINDOW_DAYS || '30', 10)
  : 30;
const MAX_LANGUAGES = Number.parseInt(process.env.MAX_LANGUAGES || '5', 10) > 0
  ? Number.parseInt(process.env.MAX_LANGUAGES || '5', 10)
  : 5;
const EXCLUDED_REPOS = new Set(
  (process.env.EXCLUDED_REPOS ?? 'ebounoluwa')
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean),
);
const GITHUB_TOKEN = (process.env.GITHUB_TOKEN || '').trim();

const API_BASE = 'https://api.github.com';
const TIME_ZONE = 'Africa/Porto-Novo';
const ACTIVITY_TYPES = new Set([
  'PushEvent',
  'PullRequestEvent',
  'IssuesEvent',
  'ReleaseEvent',
  'CreateEvent',
]);
const ACTIVITY_CREATE_REF_TYPES = new Set(['repository', 'tag']);

const THEMES = {
  light: {
    background: '#ffffff',
    border: '#d0d7de',
    surface: '#f6f8fa',
    title: '#1f2328',
    text: '#1f2328',
    muted: '#59636e',
    accent: '#0969da',
    barIdle: '#d8dee4',
  },
  dark: {
    background: '#0d1117',
    border: '#30363d',
    surface: '#161b22',
    title: '#f0f6fc',
    text: '#e6edf3',
    muted: '#9198a1',
    accent: '#4493f8',
    barIdle: '#21262d',
  },
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function githubGetJson(url, { allowNotFound = false, stopOn422 = false } = {}) {
  const attempts = 3;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const headers = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'ebounoluwa-activity-card',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    if (GITHUB_TOKEN) headers.Authorization = `Bearer ${GITHUB_TOKEN}`;

    let response;
    try {
      response = await fetch(url, {
        headers,
        signal: AbortSignal.timeout(20_000),
      });
    } catch (error) {
      if (attempt === attempts) throw error;
      await sleep(attempt * 2_000);
      continue;
    }

    if (response.ok) return response.json();
    if (allowNotFound && response.status === 404) return null;
    if (stopOn422 && response.status === 422) return null;

    const retryable = response.status === 403 || response.status === 429 || response.status >= 500;
    if (retryable && attempt < attempts) {
      const retryAfter = Number(response.headers.get('retry-after'));
      const delayMs = Number.isFinite(retryAfter) && retryAfter > 0
        ? Math.min(retryAfter, 30) * 1_000
        : attempt * 3_000;
      await sleep(delayMs);
      continue;
    }

    const body = (await response.text()).slice(0, 200);
    throw new Error(`GitHub API error ${response.status} for ${url}: ${body}`);
  }

  throw new Error(`GitHub API request failed for ${url}`);
}

async function fetchPublicPages(pathname, { maxPages = 5, stopOn422 = false } = {}) {
  const items = [];

  for (let page = 1; page <= maxPages; page += 1) {
    const separator = pathname.includes('?') ? '&' : '?';
    const url = `${API_BASE}${pathname}${separator}per_page=100&page=${page}`;
    const data = await githubGetJson(url, { stopOn422: stopOn422 && page > 1 });

    if (data === null) break;
    if (!Array.isArray(data)) {
      throw new Error(`Unexpected GitHub API response for ${url}`);
    }

    items.push(...data);
    if (data.length < 100) break;
  }

  return items;
}

function dateParts(input) {
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return null;

  const parts = new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: TIME_ZONE,
  }).formatToParts(date);

  const get = (type) => parts.find((part) => part.type === type)?.value;
  return { year: get('year'), month: get('month'), day: get('day') };
}

function dateKey(input) {
  const parts = dateParts(input);
  if (!parts) return null;
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function shiftDateKey(key, offsetDays) {
  const [year, month, day] = key.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + offsetDays, 12));
  return [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, '0'),
    String(date.getUTCDate()).padStart(2, '0'),
  ].join('-');
}

function formatFrenchDate(input) {
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return null;

  try {
    return new Intl.DateTimeFormat('fr-FR', {
      dateStyle: 'long',
      timeZone: TIME_ZONE,
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

function isActivityEvent(event) {
  if (!event || !ACTIVITY_TYPES.has(event.type)) return false;
  if (event.type === 'CreateEvent') {
    return ACTIVITY_CREATE_REF_TYPES.has(event.payload?.ref_type);
  }
  return true;
}

function isUsableRepo(repo) {
  if (!repo || repo.private !== false || repo.fork === true || !repo.full_name) return false;
  if (!repo.owner?.login) return false;
  const fullKey = String(repo.full_name).toLowerCase();
  const shortName = String(repo.name || '').toLowerCase();
  return !EXCLUDED_REPOS.has(fullKey) && !EXCLUDED_REPOS.has(shortName);
}

async function collectActivity() {
  const [ownedRepos, events] = await Promise.all([
    fetchPublicPages(`/users/${encodeURIComponent(USERNAME)}/repos?type=owner&sort=pushed`),
    fetchPublicPages(`/users/${encodeURIComponent(USERNAME)}/events/public`, {
      maxPages: 3,
      stopOn422: true,
    }),
  ]);

  const usernameKey = USERNAME.toLowerCase();
  const publicReposByKey = new Map();

  const addRepo = (repo) => {
    if (!isUsableRepo(repo)) return;
    const key = String(repo.full_name).toLowerCase();
    if (!publicReposByKey.has(key)) publicReposByKey.set(key, repo);
  };

  for (const repo of ownedRepos) {
    const owner = String(repo?.owner?.login || '').toLowerCase();
    if (owner !== usernameKey) continue;
    addRepo(repo);
  }

  const externalRepoKeys = new Set();
  for (const event of events) {
    if (!isActivityEvent(event)) continue;
    const fullName = String(event.repo?.name || '');
    const key = fullName.toLowerCase();
    if (!key || publicReposByKey.has(key) || EXCLUDED_REPOS.has(key)) continue;
    externalRepoKeys.add(fullName);
  }

  for (const fullName of externalRepoKeys) {
    const repo = await githubGetJson(`${API_BASE}/repos/${fullName}`, { allowNotFound: true });
    if (!repo) continue;
    const owner = String(repo?.owner?.login || '').toLowerCase();
    if (owner === usernameKey) continue;
    addRepo(repo);
  }

  const publicRepoKeys = new Set(publicReposByKey.keys());
  const seenEventIds = new Set();
  const publicActivityEvents = [];

  for (const event of events) {
    if (!event || !event.id || seenEventIds.has(event.id)) continue;
    seenEventIds.add(event.id);
    if (!isActivityEvent(event)) continue;
    const repoKey = String(event.repo?.name || '').toLowerCase();
    if (!repoKey || !publicRepoKeys.has(repoKey)) continue;
    const timestamp = Date.parse(event.created_at);
    if (!Number.isFinite(timestamp)) continue;
    publicActivityEvents.push(event);
  }

  const now = Date.now();
  const cutoff = now - WINDOW_DAYS * 24 * 60 * 60 * 1_000;
  const relevantEvents = publicActivityEvents.filter(
    (event) => Date.parse(event.created_at) >= cutoff,
  );

  const activeRepoKeys = new Set(
    relevantEvents.map((event) => String(event.repo.name).toLowerCase()),
  );

  const todayKey = dateKey(now);
  const dayKeys = Array.from(
    { length: WINDOW_DAYS },
    (_, index) => shiftDateKey(todayKey, index - (WINDOW_DAYS - 1)),
  );

  const eventCountByDay = new Map();
  for (const event of relevantEvents) {
    const key = dateKey(event.created_at);
    if (!key) continue;
    eventCountByDay.set(key, (eventCountByDay.get(key) || 0) + 1);
  }

  const dailyCounts = dayKeys.map((key) => eventCountByDay.get(key) || 0);
  const activeDayCount = dailyCounts.filter((count) => count > 0).length;

  const eventTimestamps = publicActivityEvents
    .map((event) => Date.parse(event.created_at))
    .filter(Number.isFinite);
  const ownedRepoTimestamps = [...publicReposByKey.values()]
    .filter((repo) => String(repo?.owner?.login || '').toLowerCase() === usernameKey)
    .map((repo) => Date.parse(repo.pushed_at))
    .filter(Number.isFinite);
  const lastActivityTimestamp = [...eventTimestamps, ...ownedRepoTimestamps]
    .sort((a, b) => b - a)[0] ?? null;

  const languageCounts = new Map();
  for (const repo of publicReposByKey.values()) {
    if (!repo.language) continue;
    const language = String(repo.language).trim();
    if (!language) continue;
    languageCounts.set(language, (languageCounts.get(language) || 0) + 1);
  }
  const languages = [...languageCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, MAX_LANGUAGES)
    .map(([language]) => language);

  return {
    lastActivityLabel: lastActivityTimestamp
      ? formatFrenchDate(lastActivityTimestamp)
      : null,
    activeRepoCount: activeRepoKeys.size,
    totalPublicRepoCount: publicReposByKey.size,
    activeDayCount,
    languages,
    dailyCounts,
  };
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function truncateText(value, maxChars) {
  const text = String(value);
  if (text.length <= maxChars) return text;
  return `${text.slice(0, Math.max(0, maxChars - 1)).trimEnd()}…`;
}

function renderCard(stats, theme) {
  const width = 880;
  const height = 300;
  const padding = 24;
  const contentWidth = width - padding * 2;
  const gap = 14;
  const cardWidth = Math.floor((contentWidth - gap * 2) / 3);
  const cardTop = 58;
  const cardHeight = 86;
  const cardXs = [
    padding,
    padding + cardWidth + gap,
    padding + (cardWidth + gap) * 2,
  ];

  const lastActivity = stats.lastActivityLabel || 'Aucune activité';
  const lastActivityFontSize = lastActivity.length > 16 ? 17 : 21;
  const statsValues = [
    lastActivity,
    `${stats.activeRepoCount} / ${stats.totalPublicRepoCount}`,
    `${stats.activeDayCount} / ${stats.windowDays}`,
  ];
  const statsLabels = [
    'DERNIÈRE ACTIVITÉ PUBLIQUE',
    'DÉPÔTS PUBLICS ACTIFS',
    'JOURS AVEC ACTIVITÉ PUBLIQUE',
  ];
  const languagesText = stats.languages.length > 0
    ? truncateText(stats.languages.join(', '), 88)
    : '—';

  const fontFamily = "'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif";

  const cards = cardXs.map((x, index) => {
    const valueFontSize = index === 0 ? lastActivityFontSize : 22;
    return [
      `  <g>`,
      `    <rect x="${x}" y="${cardTop}" width="${cardWidth}" height="${cardHeight}" rx="10" fill="${theme.surface}" stroke="${theme.border}"/>`,
      `    <text x="${x + 16}" y="${cardTop + 28}" font-family="${fontFamily}" font-size="10.5" font-weight="600" letter-spacing="0.6" fill="${theme.muted}">${escapeXml(statsLabels[index])}</text>`,
      `    <text x="${x + 16}" y="${cardTop + 62}" font-family="${fontFamily}" font-size="${valueFontSize}" font-weight="700" fill="${theme.title}">${escapeXml(statsValues[index])}</text>`,
      `  </g>`,
    ].join('\n');
  }).join('\n');

  const maxCount = Math.max(1, ...stats.dailyCounts);
  const barsTop = 238;
  const barsBaseline = 278;
  const barsHeight = barsBaseline - barsTop;
  const slot = contentWidth / stats.dailyCounts.length;
  const barWidth = Math.max(3, Math.min(18, slot - 4));

  const bars = stats.dailyCounts.map((count, index) => {
    const barHeight = count > 0
      ? Math.max(4, Math.round((count / maxCount) * barsHeight))
      : 3;
    const x = padding + index * slot + (slot - barWidth) / 2;
    const y = barsBaseline - barHeight;
    const fill = count > 0 ? theme.accent : theme.barIdle;
    return `    <rect x="${x.toFixed(1)}" y="${y}" width="${barWidth.toFixed(1)}" height="${barHeight}" rx="2" fill="${fill}"/>`;
  }).join('\n');

  const ariaLabel = `Activité publique des ${stats.windowDays} derniers jours : ${stats.activeRepoCount} dépôt(s) actif(s) sur ${stats.totalPublicRepoCount}, ${stats.activeDayCount} jour(s) actif(s).`;

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeXml(ariaLabel)}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `  <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="14" fill="${theme.background}" stroke="${theme.border}"/>`,
    `  <text x="${padding}" y="40" font-family="${fontFamily}" font-size="19" font-weight="700" fill="${theme.title}">Activité publique récente</text>`,
    `  <text x="${width - padding}" y="40" text-anchor="end" font-family="${fontFamily}" font-size="12" fill="${theme.muted}">@${escapeXml(USERNAME)} · ${stats.windowDays} derniers jours</text>`,
    cards,
    `  <text x="${padding}" y="168" font-family="${fontFamily}" font-size="10.5" font-weight="600" letter-spacing="0.6" fill="${theme.muted}">LANGAGES PRINCIPAUX DES DÉPÔTS PUBLICS</text>`,
    `  <text x="${padding}" y="190" font-family="${fontFamily}" font-size="14.5" font-weight="600" fill="${theme.title}">${escapeXml(languagesText)}</text>`,
    `  <line x1="${padding}" y1="208" x2="${width - padding}" y2="208" stroke="${theme.border}"/>`,
    `  <text x="${padding}" y="228" font-family="${fontFamily}" font-size="10.5" font-weight="600" letter-spacing="0.6" fill="${theme.muted}">ACTIVITÉ PAR JOUR</text>`,
    bars,
    `  <text x="${padding}" y="292" font-family="${fontFamily}" font-size="10" fill="${theme.muted}">il y a ${stats.windowDays} jours</text>`,
    `  <text x="${width - padding}" y="292" text-anchor="end" font-family="${fontFamily}" font-size="10" fill="${theme.muted}">aujourd'hui</text>`,
    '</svg>',
    '',
  ].join('\n');
}

async function writeIfChanged(filePath, content) {
  let previous = null;
  try {
    previous = await readFile(filePath, 'utf8');
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }

  if (previous === content) return false;
  await writeFile(filePath, content, 'utf8');
  return true;
}

async function main() {
  const activity = await collectActivity();
  const stats = {
    ...activity,
    windowDays: WINDOW_DAYS,
  };

  for (const [name, value] of Object.entries(stats)) {
    if (name === 'dailyCounts') {
      if (value.length !== WINDOW_DAYS || value.some((count) => !Number.isFinite(count))) {
        throw new Error('Invalid daily activity series');
      }
      continue;
    }
    if (name === 'languages') continue;
    if (name === 'lastActivityLabel') continue;
    if (!Number.isFinite(value) || value < 0) {
      throw new Error(`Invalid metric "${name}": ${value}`);
    }
  }

  const lightSvg = renderCard(stats, THEMES.light);
  const darkSvg = renderCard(stats, THEMES.dark);

  for (const [label, svg] of [['light', lightSvg], ['dark', darkSvg]]) {
    if (svg.length > 50_000) throw new Error(`Generated ${label} SVG is too large`);
    if (/<script/i.test(svg)) throw new Error(`Generated ${label} SVG is unsafe`);
  }

  await mkdir(ASSETS_DIR, { recursive: true });
  const lightChanged = await writeIfChanged(path.join(ASSETS_DIR, 'activity-light.svg'), lightSvg);
  const darkChanged = await writeIfChanged(path.join(ASSETS_DIR, 'activity-dark.svg'), darkSvg);
  const changed = lightChanged || darkChanged;

  console.log(
    [
      `Activité publique (${WINDOW_DAYS} j) pour @${USERNAME}`,
      `dernière=${stats.lastActivityLabel || 'aucune'}`,
      `dépôts=${stats.activeRepoCount}/${stats.totalPublicRepoCount}`,
      `jours=${stats.activeDayCount}/${WINDOW_DAYS}`,
      `langages=${stats.languages.join(', ') || '—'}`,
      changed ? 'cartes mises à jour' : 'aucun changement',
    ].join(' · '),
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
