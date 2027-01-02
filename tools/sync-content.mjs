#!/usr/bin/env node
// Content metadata uses only the flat YAML fields emitted by admin/config.yml.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://starsofdeduce.github.io';
const OUTPUTS = ['data/posts-index.json', 'sitemap.xml', 'feed.xml'];
const VALID_ID = /^[a-z0-9_-]+$/i; // Keep in step with js/post.js.
const WORDS = /\p{Script=Han}|[\p{Script=Latin}\d]+(?:['’\-][\p{Script=Latin}\d]+)*/gu;
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;

function yamlError(message) {
  throw new Error(`Invalid frontmatter: ${message}`);
}

// Handle YAML quotes/comments without splitting commas or # inside a quote.
function yamlParts(value, splitCommas = false) {
  const parts = [];
  let quote = '';
  let start = 0;
  for (let i = 0; i < value.length; i += 1) {
    const char = value[i];
    if (quote) {
      if (quote === '"' && char === '\\') i += 1;
      else if (char === quote) {
        if (quote === "'" && value[i + 1] === "'") i += 1;
        else quote = '';
      }
    } else if ((char === '"' || char === "'") && /(?:^|[\[,])\s*$/.test(value.slice(start, i))) {
      quote = char;
    } else if (char === '#' && (i === 0 || /\s/.test(value[i - 1]))) {
      value = value.slice(0, i);
      break;
    } else if (splitCommas && char === ',') {
      parts.push(value.slice(start, i).trim());
      start = i + 1;
    }
  }
  if (quote) yamlError('unclosed quoted value');
  parts.push(value.slice(start).trim());
  return parts;
}

function yamlScalar(source) {
  const value = yamlParts(source)[0];
  if (value.startsWith('"')) {
    // JSON escapes are the subset of YAML string escapes used by this CMS.
    try { return JSON.parse(value); }
    catch { return yamlError('invalid double-quoted string'); }
  }
  if (value.startsWith("'")) {
    if (!value.endsWith("'")) yamlError('invalid single-quoted string');
    return value.slice(1, -1).replaceAll("''", "'");
  }
  if (/^true$/i.test(value)) return true;
  if (/^false$/i.test(value)) return false;
  if (!value || value === '~' || /^null$/i.test(value)) return null;
  if (/^[&*!{\[]/.test(value)) yamlError('unsupported YAML structure');
  return value;
}

export function parseFrontmatter(markdown) {
  const source = markdown.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const header = source.match(/^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/);
  if (!header) yamlError('expected a YAML header between --- lines');
  const lines = header[1].split('\n');
  const meta = {};
  for (let i = 0; i < lines.length; i += 1) {
    if (!lines[i].trim() || /^\s*#/.test(lines[i])) continue;
    const entry = lines[i].match(/^([\w-]+):[ \t]*(.*)$/);
    if (!entry) yamlError(`unexpected line ${i + 2}`);
    const [, field, raw] = entry;
    if (Object.hasOwn(meta, field)) yamlError(`duplicate ${field}`);
    // Decap may wrap long strings and emit indented or indentless tag lists.
    const continuation = [];
    while (i + 1 < lines.length && (/^[ \t]+\S/.test(lines[i + 1]) || !lines[i + 1].trim() ||
      (field === 'tags' && /^-\s+/.test(lines[i + 1])))) {
      continuation.push(lines[++i]);
    }
    if (field === 'tags') {
      const value = yamlParts(raw.trimStart().startsWith('[') ? [raw, ...continuation.map(line => line.trim())].join(' ') : raw)[0];
      if (value.startsWith('[')) {
        if (!value.endsWith(']')) yamlError('tags must be a complete inline list');
        meta.tags = value.slice(1, -1).trim() ? yamlParts(value.slice(1, -1), true).filter(Boolean).map(yamlScalar) : [];
      } else if (/^(?:null|~)$/i.test(value)) {
        meta.tags = [];
      } else if (value) {
        yamlError('tags must be an inline or block list');
      } else {
        meta.tags = continuation.filter(line => line.trim() && !/^\s*#/.test(line)).map(line => {
          const tag = line.match(/^\s*-\s+(.*)$/);
          if (!tag) yamlError('invalid tags list entry');
          return yamlScalar(tag[1]);
        });
      }
    } else if (/^[|>][+-]?(?:\s+#.*)?$/.test(raw.trim())) {
      const nonempty = continuation.filter(line => line.trim());
      const indent = nonempty.length ? Math.min(...nonempty.map(line => line.match(/^ */)[0].length)) : 0;
      const block = continuation.map(line => line.slice(indent)).join('\n').replace(/\n+$/, '');
      meta[field] = raw[0] === '>' ? block.replace(/([^\n])\n(?=[^\n])/g, '$1 ') : block;
    } else {
      const wrapped = continuation.filter(line => line.trim() && !/^\s*#/.test(line)).map(line => line.trim());
      meta[field] = yamlScalar([raw, ...wrapped].join(' '));
    }
  }
  return { meta, body: source.slice(header[0].length) };
}

function withoutCode(markdown) {
  let fence = null;
  return markdown.split('\n').filter(line => {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (!fence && marker) {
      fence = marker[1];
      return false;
    }
    if (fence) {
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = null;
      return false;
    }
    return !/^(?: {4}|\t)/.test(line);
  }).join('\n');
}

function decodeEntities(text) {
  const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  return text.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (entity, code) => {
    if (!code.startsWith('#')) return named[code.toLowerCase()];
    const point = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1));
    return point > 0 && point <= 0x10ffff && !(point >= 0xd800 && point <= 0xdfff) ? String.fromCodePoint(point) : entity;
  });
}

function stripHtmlComments(text) {
  let result = text;
  for (let start = result.indexOf('<!--'); start !== -1; start = result.indexOf('<!--')) {
    const end = result.indexOf('-->', start + 4);
    result = end === -1 ? result.slice(0, start) : result.slice(0, start) + result.slice(end + 3);
  }
  return result;
}

function stripHtmlTags(text) {
  let result = text;
  for (;;) {
    const start = result.indexOf('<');
    if (start === -1) break;
    const end = result.indexOf('>', start + 1);
    if (end === -1) break;
    result = result.slice(0, start) + result.slice(end + 1);
  }
  return result;
}

export function markdownText(markdown) {
  const withoutLinks = stripHtmlComments(markdown)
    .replace(/!\[[^\]]*\](?:\([^)]*\)|\[[^\]]*\])/g, '')
    .replace(/\[([^\]]+)\](?:\([^)]*\)|\[[^\]]*\])/g, '$1')
    .replace(/<(https?:\/\/[^>]+)>/g, '$1');
  return decodeEntities(stripHtmlTags(withoutLinks)
    .replace(/^\s{0,3}\[[^\]]+\]:.*$/gm, '')
    .replace(/^\s{0,3}(?:#{1,6}\s+|>\s?|[-+*]\s+|\d+[.)]\s+)/gm, '')
    .replace(/\\([\\`*{}\[\]()#+\-.!_>~])/g, '$1')
    .replace(/[`*_~]/g, '')
    .replace(/\s+/g, ' ').trim());
}

export function firstParagraph(body) {
  const prose = stripHtmlComments(withoutCode(body));
  const paragraph = [];
  for (const line of [...prose.split('\n'), '']) {
    const structural = /^\s*(?:#{1,6}\s|[-*_]{3,}\s*$|[-+*]\s|\d+[.)]\s|[|>]|!\[|<|\[[^\]]+\]:|(?:=+|-+)\s*$)/.test(line);
    if (!line.trim() || structural) {
      if (paragraph.length) return markdownText(paragraph.join(' '));
    } else paragraph.push(line.trim());
  }
  return '';
}

function isDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
}

export function makePost(id, markdown, previous) {
  if (!VALID_ID.test(id)) throw new Error(`Invalid post slug: ${id}`);
  const { meta, body } = parseFrontmatter(markdown);
  if (typeof meta.title !== 'string' || !meta.title.trim()) throw new Error('title must be a nonempty string');
  const date = meta.date ?? previous?.date;
  if (!isDate(date)) throw new Error('date must be a real calendar date in YYYY-MM-DD format');
  if (meta.description != null && typeof meta.description !== 'string') throw new Error('description must be text');
  const tags = meta.tags ?? [];
  if (!Array.isArray(tags) || tags.some(tag => typeof tag !== 'string' || !tag.trim())) throw new Error('tags must contain nonempty strings');
  if (Object.hasOwn(meta, 'featured') && typeof meta.featured !== 'boolean') throw new Error('featured must be true or false');
  const title = meta.title.trim();
  const description = meta.description?.trim() || '';
  // Editorial excerpts may be paraphrases. Retain them while their article's
  // title and description still agree; refresh them when that context changes.
  const keepExcerpt = previous?.title === title && previous?.description === description &&
    typeof previous.excerpt === 'string' && previous.excerpt.trim();
  const excerpt = keepExcerpt ? previous.excerpt.trim() : firstParagraph(body) || description || title;
  // Count Han characters and Latin/number words, like the reader's fallback.
  // Omit code, images, and the repeated H1 title from the reading estimate.
  const text = markdownText(withoutCode(body).replace(/^ {0,3}#\s+.*$/gm, ''));
  const chars = [...text.matchAll(WORDS)].length;
  return {
    id, title, description, date, tags: [...new Set(tags.map(tag => tag.trim()))],
    chars, readingMinutes: Math.max(1, Math.ceil(chars / 300)),
    featured: meta.featured ?? (previous?.featured === true), excerpt
  };
}

function xml(value) {
  return String(value).toWellFormed().replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&apos;');
}

const postUrl = post => `${SITE}/post.html?id=${encodeURIComponent(post.id)}`;

export function generateFiles(records) {
  const posts = [...records].sort((a, b) => compare(b.date, a.date) || compare(a.id, b.id));
  const urls = [
    { url: `${SITE}/`, frequency: 'weekly', priority: '1.0' },
    { url: `${SITE}/desk.html`, frequency: 'weekly', priority: '0.9' },
    ...posts.map(post => ({ url: postUrl(post), date: post.date, frequency: 'monthly', priority: '0.8' }))
  ];
  const sitemap = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.flatMap(url => ['  <url>', `    <loc>${xml(url.url)}</loc>`, ...(url.date ? [`    <lastmod>${url.date}</lastmod>`] : []),
      `    <changefreq>${url.frequency}</changefreq>`, `    <priority>${url.priority}</priority>`, '  </url>']), '</urlset>', ''].join('\n');
  const feed = ['<?xml version="1.0" encoding="UTF-8"?>', '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>', '    <title>StarsofDeduce · 文章档案</title>', `    <link>${SITE}/</link>`,
    '    <description>StarsofDeduce 的开发记录：Windows、交互设计与独立开发。</description>', '    <language>zh-CN</language>',
    `    <atom:link href="${SITE}/feed.xml" rel="self" type="application/rss+xml" />`,
    ...posts.flatMap(post => ['    <item>', `      <title>${xml(post.title)}</title>`, `      <link>${xml(postUrl(post))}</link>`,
      `      <guid isPermaLink="true">${xml(postUrl(post))}</guid>`,
      `      <pubDate>${new Date(`${post.date}T00:00:00Z`).toUTCString()}</pubDate>`,
      `      <description>${xml(post.description || post.excerpt)}</description>`,
      ...post.tags.map(tag => `      <category>${xml(tag)}</category>`), '    </item>']), '  </channel>', '</rss>', ''].join('\n');
  return { 'data/posts-index.json': `${JSON.stringify(posts, null, 2)}\n`, 'sitemap.xml': sitemap, 'feed.xml': feed };
}

async function optionalRead(path) {
  try { return await readFile(path, 'utf8'); }
  catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}

async function postFiles() {
  return (await readdir(join(ROOT, 'posts'), { withFileTypes: true }))
    .filter(entry => entry.isFile() && entry.name.endsWith('.md')).map(entry => entry.name).sort(compare);
}

async function loadPosts() {
  const stored = await optionalRead(join(ROOT, OUTPUTS[0]));
  const previous = stored === null ? [] : JSON.parse(stored.replace(/^\uFEFF/, ''));
  if (!Array.isArray(previous)) throw new Error('data/posts-index.json must be an array');
  const byId = new Map(previous.map(post => [post.id, post]));
  return Promise.all((await postFiles()).map(async filename => {
    try { return makePost(filename.slice(0, -3), await readFile(join(ROOT, 'posts', filename), 'utf8'), byId.get(filename.slice(0, -3))); }
    catch (error) { throw new Error(`posts/${filename}: ${error.message}`); }
  }));
}

async function walkFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  return (await Promise.all(entries.map(entry => entry.isDirectory() ? walkFiles(join(directory, entry.name)) :
    entry.isFile() ? [join(directory, entry.name)] : []))).flat();
}

export function pathLeak(text) {
  return /(?:\bfile:\/{2,}|(?<![a-z0-9])[a-z]:[\\/]|\\\\[^\\\s]+\\|(?:^|[\s"'>(=:])\/(?:Users|home|root|tmp|private|var|mnt|Volumes|media|workspace|workspaces|etc|opt|usr|srv|run)(?:\/|$))/im.test(decodeEntities(text));
}

export function cspErrors(html) {
  const errors = [];
  const policies = [];
  for (const [tag] of stripHtmlComments(html).matchAll(/<meta\b[^>]*>/gi)) {
    const attributes = {};
    for (const attribute of tag.matchAll(/([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
      const name = attribute[1].toLowerCase();
      if (!Object.hasOwn(attributes, name)) attributes[name] = decodeEntities(attribute[2] ?? attribute[3] ?? attribute[4]);
    }
    if (attributes['http-equiv']?.toLowerCase() === 'content-security-policy') policies.push(attributes.content || '');
  }
  if (!policies.length) errors.push('missing Content-Security-Policy meta tag');
  for (const policy of policies) {
    const directives = new Map();
    for (const part of policy.toLowerCase().split(';')) {
      const [name, ...sources] = part.trim().split(/\s+/);
      if (name && !directives.has(name)) directives.set(name, sources);
    }
    for (const name of ['script-src', 'style-src']) {
      const sources = directives.get(name) ?? directives.get('default-src');
      if (!sources) errors.push(`CSP must restrict ${name}`);
      else if (sources.includes("'unsafe-inline'")) errors.push(`CSP ${name} allows 'unsafe-inline'`);
      for (const suffix of ['-elem', '-attr']) {
        if (directives.get(name + suffix)?.includes("'unsafe-inline'")) errors.push(`CSP ${name + suffix} allows 'unsafe-inline'`);
      }
    }
  }
  return errors;
}

export async function validateSite() {
  const errors = [];
  const dataFiles = await walkFiles(join(ROOT, 'data'));
  const json = new Map();
  for (const file of [...dataFiles, ...OUTPUTS.slice(1).map(path => join(ROOT, path))]) {
    const name = relative(ROOT, file).replaceAll('\\', '/');
    const source = await optionalRead(file);
    if (source === null) { errors.push(`${name}: missing file; run node tools/sync-content.mjs`); continue; }
    if (source.startsWith('\uFEFF')) errors.push(`${name}: UTF-8 BOM is not allowed`);
    if (pathLeak(source)) errors.push(`${name}: local absolute path detected`);
    if (file.endsWith('.json')) {
      try {
        const parsed = JSON.parse(source);
        json.set(name, parsed);
        // Also inspect decoded strings, including JSON Unicode/slash escapes.
        JSON.stringify(parsed, (_key, value) => {
          if (typeof value === 'string' && pathLeak(value)) errors.push(`${name}: local absolute path detected in JSON value`);
          return value;
        });
      } catch (error) { errors.push(`${name}: invalid JSON (${error.message})`); }
    }
  }
  const index = json.get('data/posts-index.json');
  const markdownIds = new Set((await postFiles()).map(file => file.slice(0, -3)));
  const indexIds = new Set();
  if (!Array.isArray(index)) errors.push('data/posts-index.json: expected a JSON array');
  else for (const post of index) {
    if (!post || typeof post.id !== 'string' || !VALID_ID.test(post.id)) { errors.push('posts-index.json: entry has an invalid id'); continue; }
    if (indexIds.has(post.id)) errors.push(`posts-index.json: duplicate id ${post.id}`);
    indexIds.add(post.id);
    if (!markdownIds.has(post.id)) errors.push(`posts-index.json: posts/${post.id}.md is missing`);
  }
  for (const id of markdownIds) if (!indexIds.has(id)) errors.push(`posts/${id}.md: missing from posts-index.json`);
  const htmlFiles = (await readdir(ROOT, { withFileTypes: true })).filter(entry => entry.isFile() && entry.name.endsWith('.html'));
  for (const { name } of htmlFiles) {
    for (const error of cspErrors(await readFile(join(ROOT, name), 'utf8'))) errors.push(`${name}: ${error}`);
  }
  if (errors.length) throw new Error(`Static site validation failed:\n${[...new Set(errors)].map(error => `  - ${error}`).join('\n')}`);
  console.log(`Validated ${json.size} JSON files, ${markdownIds.size} indexed posts, ${htmlFiles.length} root HTML CSPs, and public data paths.`);
}

export async function main(args = process.argv.slice(2)) {
  if (args.length > 1 || (args.length && !['--check', '--validate'].includes(args[0]))) {
    throw new Error('Usage: node tools/sync-content.mjs [--check | --validate]');
  }
  if (args[0] === '--validate') return validateSite();
  const posts = await loadPosts();
  const files = generateFiles(posts);
  const changed = [];
  for (const [name, expected] of Object.entries(files)) {
    const actual = await optionalRead(join(ROOT, name));
    if (actual === expected) continue;
    changed.push(name);
    if (args[0] === '--check') {
      const before = actual?.split('\n') ?? [];
      const after = expected.split('\n');
      const first = after.findIndex((line, i) => line !== before[i]);
      const line = first < 0 ? after.length : first;
      console.error(`${name}: ${actual === null ? 'missing' : `out of sync at line ${line + 1} (${before.length - 1} -> ${after.length - 1} lines)`}`);
      console.error(`  - ${actual === null ? '(missing file)' : JSON.stringify(before[line] ?? '(end of file)')}`);
      console.error(`  + ${JSON.stringify(after[line] ?? '(end of file)')}`);
    } else await writeFile(join(ROOT, name), expected, 'utf8');
  }
  if (args[0] === '--check' && changed.length) throw new Error(`${changed.length} generated file(s) differ. Run node tools/sync-content.mjs and include the generated files.`);
  console.log(args[0] === '--check' ? `All ${OUTPUTS.length} generated files are synchronized (${posts.length} posts).` :
    `Synchronized ${posts.length} posts; ${changed.length ? `updated ${changed.join(', ')}` : 'all generated files already current'}.`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
