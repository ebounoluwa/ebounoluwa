#!/usr/bin/env node

import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONFIG_PATH = path.join(ROOT, 'config', 'profile.json');
const README_PATH = path.join(ROOT, 'README.md');

const START_MARKER = '<!-- AUTO:ACTIVITY:START -->';
const END_MARKER = '<!-- AUTO:ACTIVITY:END -->';
const API_BASE = 'https://api.github.com';

// Only public events that represent actual work/activity on a public repository.
const ACTIVITY_TYPES = new Set([
  'PushEvent',
  'PullRequestEvent',
  'IssuesEvent',
  'ReleaseEvent',
  'CreateEvent',
]);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function githubGetJson(url) {
  const attempts = 3;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    let response;

    try {
      response = await fetch(url, {
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': 'ebounoluwa-profile-readme-updater',
          'X-GitHub-Api-Version': '2022-11-28',
        },
        signal: AbortSignal.timeout(20_000),
      });
    } catch (error) {
      if (attempt === attempts) throw error;
      await sleep(attempt * 2_000);
      continue;
    }

    if (response.ok) {
      return response.json();
    }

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

async function fetchPublicPages(pathname, maxPages = 5) {
  const items = [];

  for (let page = 1; page <= maxPages; page += 1) {
    const separator = pathname.includes('?') ? '&' : '?';
    const url = `${API_BASE}${pathname}${separator}per_page=100&page=${page}`;
    const data = await githubGetJson(url);

    if (!Array.isArray(data)) {
      throw new Error(`Unexpected GitHub API response for ${url}`);
    }

    items.push(...data);
    if (data.length < 100) break;
  }

  return items;
}

function formatFrenchDate(isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return null;

  try {
    return new Intl.DateTimeFormat('fr-FR', {
      dateStyle: 'long',
      timeZone: 'Africa/Porto-Novo',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

function dateKeyInTimezone(isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return null;

  try {
    return new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone: 'Africa/Porto-Novo',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

function pluralize(count, singular, plural) {
  return `${count} ${count === 1 ? singular : plural}`;
}

function escapeTableCell(value) {
  return String(value).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

function buildBlock({
  lastActivity,
  activeRepoCount,
  totalPublicRepoCount,
  activeDayCount,
  languages,
  windowDays,
}) {
  const lastActivityValue = lastActivity
    ? `**${formatFrenchDate(lastActivity)}**`
    : 'Aucune activité publique';

  const activityValue =
    `**${pluralize(activeRepoCount, 'dépôt actif', 'dépôts actifs')}** sur ` +
    pluralize(totalPublicRepoCount, 'public', 'publics');

  const languagesValue = languages.length > 0
    ? languages.map(escapeTableCell).join(', ')
    : '—';

  const periodLabel = pluralize(windowDays, 'jour', 'jours');

  const activeDaysValue = activeDayCount > 0
    ? `${pluralize(activeDayCount, 'jour avec activité publique', 'jours avec activité publique')}`
    : 'Aucune activité publique enregistrée';

  const periodSuffix = windowDays === 1 ? 'dernier jour' : `${windowDays} derniers jours`;
  const activeDaysNote = `<sub>${activeDaysValue} sur les ${periodSuffix}.</sub>`;

  const table = [
    `| Dernière activité publique | Dépôts publics actifs (${periodLabel}) | Langages principaux des dépôts publics |`,
    '|:---:|:---:|:---:|',
    `| ${lastActivityValue} | ${activityValue} | ${languagesValue} |`,
  ].join('\n');

  return `${table}\n\n${activeDaysNote}`;
}

async function main() {
  const config = JSON.parse(await readFile(CONFIG_PATH, 'utf8'));
  const username = String(config.githubUsername || '').trim();
  const windowDays = Number(config.windowDays) > 0 ? Number(config.windowDays) : 30;
  const maxLanguages = Number(config.maxLanguages) > 0 ? Number(config.maxLanguages) : 5;
  const excludedRepos = new Set(
    (Array.isArray(config.excludedRepos) ? config.excludedRepos : [])
      .map((repo) => String(repo).toLowerCase()),
  );

  if (!username) {
    throw new Error('config/profile.json is missing githubUsername');
  }

  const [repos, events] = await Promise.all([
    fetchPublicPages(`/users/${encodeURIComponent(username)}/repos?type=owner&sort=pushed`),
    fetchPublicPages(`/users/${encodeURIComponent(username)}/events/public`),
  ]);

  const usernameKey = username.toLowerCase();
  const publicReposByKey = new Map();

  const addPublicRepo = (repo) => {
    if (!repo || repo.private !== false || repo.fork === true || !repo.full_name) return;
    const fullName = String(repo.full_name);
    const shortName = String(repo.name || '').toLowerCase();
    const fullKey = fullName.toLowerCase();
    if (excludedRepos.has(fullKey) || excludedRepos.has(shortName)) return;
    if (!publicReposByKey.has(fullKey)) publicReposByKey.set(fullKey, repo);
  };

  for (const repo of repos) {
    const owner = String(repo?.owner?.login || '').toLowerCase();
    if (owner !== usernameKey) continue;
    addPublicRepo(repo);
  }

  // Include public organization repositories the user contributed to, since
  // they do not appear in /users/{username}/repos?type=owner.
  const externalRepoKeys = new Set();
  for (const event of events) {
    if (!event || !ACTIVITY_TYPES.has(event.type)) continue;
    if (event.type === 'CreateEvent') {
      const refType = event.payload?.ref_type;
      if (refType !== 'repository' && refType !== 'tag') continue;
    }
    const fullName = String(event.repo?.name || '');
    const key = fullName.toLowerCase();
    if (!key || publicReposByKey.has(key) || excludedRepos.has(key)) continue;
    externalRepoKeys.add(fullName);
  }

  for (const fullName of externalRepoKeys) {
    let repo;
    try {
      repo = await githubGetJson(`${API_BASE}/repos/${fullName}`);
    } catch (error) {
      if (error instanceof Error && error.message.startsWith('GitHub API error 404')) continue;
      throw error;
    }
    if (String(repo?.owner?.login || '').toLowerCase() === usernameKey) continue;
    addPublicRepo(repo);
  }

  const currentPublicRepos = [...publicReposByKey.values()];

  const publicRepoKeys = new Set(publicReposByKey.keys());

  const now = Date.now();
  const cutoff = now - windowDays * 24 * 60 * 60 * 1_000;
  const seenEventIds = new Set();
  const relevantEvents = [];

  for (const event of events) {
    if (!event || !event.id || seenEventIds.has(event.id)) continue;
    seenEventIds.add(event.id);

    if (!ACTIVITY_TYPES.has(event.type)) continue;
    if (event.type === 'CreateEvent') {
      const refType = event.payload?.ref_type;
      if (refType !== 'repository' && refType !== 'tag') continue;
    }

    const repoName = String(event.repo?.name || '').toLowerCase();
    if (!repoName || !publicRepoKeys.has(repoName)) continue;

    const timestamp = Date.parse(event.created_at);
    if (!Number.isFinite(timestamp) || timestamp < cutoff) continue;

    relevantEvents.push(event);
  }

  const activeRepoKeys = new Set(
    relevantEvents.map((event) => String(event.repo.name).toLowerCase()),
  );

  const activeDayKeys = new Set(
    relevantEvents
      .map((event) => dateKeyInTimezone(event.created_at))
      .filter(Boolean),
  );

  const eventDates = relevantEvents
    .map((event) => event.created_at)
    .filter((value) => Number.isFinite(Date.parse(value)));

  const repoDates = currentPublicRepos
    .filter((repo) => String(repo.owner?.login || '').toLowerCase() === usernameKey)
    .map((repo) => repo.pushed_at)
    .filter((value) => value && Number.isFinite(Date.parse(value)));

  const lastActivity = [...eventDates, ...repoDates]
    .sort((a, b) => Date.parse(b) - Date.parse(a))[0] || null;

  const languageCounts = new Map();
  for (const repo of currentPublicRepos) {
    if (!repo.language) continue;
    const language = String(repo.language).trim();
    if (!language) continue;
    languageCounts.set(language, (languageCounts.get(language) || 0) + 1);
  }

  const languages = [...languageCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, maxLanguages)
    .map(([language]) => language);

  const block = buildBlock({
    lastActivity,
    activeRepoCount: activeRepoKeys.size,
    totalPublicRepoCount: currentPublicRepos.length,
    activeDayCount: activeDayKeys.size,
    languages,
    windowDays,
  });

  // Defensive checks: the generated block must stay short, generic, and link-free.
  if (!block.trim() || block.length > 800) {
    throw new Error('Generated activity block is empty or too long');
  }
  if (/https?:\/\//i.test(block) || /\]\(/.test(block)) {
    throw new Error('Generated activity block must not contain links');
  }

  const readme = await readFile(README_PATH, 'utf8');
  const startIndex = readme.indexOf(START_MARKER);
  const endIndex = readme.indexOf(END_MARKER);

  if (startIndex === -1 || endIndex === -1 || endIndex < startIndex) {
    throw new Error('README.md is missing valid AUTO:ACTIVITY markers');
  }
  if (readme.indexOf(START_MARKER, startIndex + 1) !== -1) {
    throw new Error('README.md contains duplicate AUTO:ACTIVITY:START markers');
  }
  if (readme.indexOf(END_MARKER, endIndex + 1) !== -1) {
    throw new Error('README.md contains duplicate AUTO:ACTIVITY:END markers');
  }

  const before = readme.slice(0, startIndex + START_MARKER.length);
  const after = readme.slice(endIndex);
  const updatedReadme = `${before}\n${block}\n${after}`;

  if (updatedReadme === readme) {
    console.log('README.md is already up to date.');
    return;
  }

  await writeFile(README_PATH, updatedReadme, 'utf8');
  console.log(
    `README.md updated: ${pluralize(relevantEvents.length, 'public event', 'public events')} ` +
    `across ${pluralize(activeRepoKeys.size, 'public repo', 'public repos')}.`,
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
