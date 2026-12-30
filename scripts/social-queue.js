#!/usr/bin/env node
/**
 * Gets the queued Facebook post for a day ready to publish.
 *
 *   npm run social:today                  today's post, in Philippine time
 *   npm run social:today -- --date 2027-01-05
 *   npm run social:check                  every post in the queue
 *
 * Posts are YAML specs in social/queue/, one for each day, with a `date` and
 * the `source` article they are based on. This checks the post against the
 * rules below, renders it and writes out/queue/<date>/image.png and post.json.
 * post-facebook.js, which holds the Page's token, needs no npm packages and
 * reads only those two files.
 */

import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import yaml from 'js-yaml';
import { rootDir, siteUrl } from './lib/content.js';

const queueDir = path.join(rootDir, 'social/queue');
const outDir = path.join(rootDir, 'out/queue');

const DISCLAIMER =
  'Ang BetterLapuLapu usa ka community project, dili opisyal nga website sa city government.';

const articleUrl = post =>
  `${siteUrl()}${post.source.replace(/^content/, '').replace(/\.md$/, '')}`;

/** Posts are about services, never about politicians, parties or elections */
const POLITICAL =
  /\b(mayor|vice[ -]?mayor|governor|gobernador|congress(man|woman)?|kongresista|senador|senator|president|presidente|councilor|konsehal|kapitan|kandidato|candidate|eleksyon|election|kampanya|campaign|party[ -]?list|partido)\b/i;

/** Every string in the post that people see */
const visibleText = post =>
  Object.entries(post)
    .filter(([key]) => !['source', 'slug', 'date', 'template'].includes(key))
    .flatMap(([, value]) =>
      typeof value === 'object' && value ? Object.values(value) : [value]
    )
    .join('\n');

const isoDate = value =>
  value instanceof Date ? value.toISOString().slice(0, 10) : String(value);

export const manilaDate = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(now);

function readQueue() {
  return fs
    .readdirSync(queueDir)
    .filter(file => file.endsWith('.yaml'))
    .sort()
    .map(file => {
      const post = yaml.load(
        fs.readFileSync(path.join(queueDir, file), 'utf8')
      );
      return { ...post, date: isoDate(post.date), file };
    });
}

function problems(post, queue) {
  const found = [];
  const caption = post.caption || '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(post.date)) found.push('needs a date');
  if (!post.file.startsWith(`${post.date}-`)) {
    found.push('the file name must start with its date');
  }
  if (queue.some(p => p !== post && p.date === post.date)) {
    found.push(`another post has the date ${post.date}`);
  }
  if (
    !/^content\/.+\.md$/.test(post.source || '') ||
    !fs.existsSync(path.join(rootDir, post.source))
  ) {
    found.push('`source` must be an article under content/');
  }
  if (!caption.includes(DISCLAIMER)) found.push('caption lacks the disclaimer');
  if (/https?:\/\/|www\./i.test(caption)) {
    found.push('caption has a link; the link goes in the first comment');
  }
  if (!post.comment) {
    found.push('needs a `comment`: a line that leads to the article');
  } else if (queue.some(p => p !== post && p.comment === post.comment)) {
    found.push('comment is the same as another post; write one that fits');
  }
  const political = visibleText(post).match(POLITICAL);
  if (political) {
    found.push(`"${political[0]}" is political; name the office or service`);
  }
  return found.map(problem => `${post.file}: ${problem}`);
}

function render(post) {
  const dir = path.join(outDir, post.date);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  execFileSync(
    process.execPath,
    [
      path.join(rootDir, 'scripts/build-social.js'),
      path.join(queueDir, post.file),
      '--strict',
      '--formats',
      'portrait',
      '--out',
      dir,
    ],
    { stdio: 'inherit' }
  );
  fs.renameSync(
    path.join(dir, post.slug, 'portrait.png'),
    path.join(dir, 'image.png')
  );
  fs.rmSync(path.join(dir, post.slug), { recursive: true });
  const hashtags = (post.hashtags || [])
    .map(tag => `#${tag.replace(/^#/, '')}`)
    .join(' ');
  fs.writeFileSync(
    path.join(dir, 'post.json'),
    JSON.stringify(
      {
        date: post.date,
        slug: post.slug,
        caption: [post.caption.trim(), hashtags].filter(Boolean).join('\n\n'),
        alt: post.alt.trim(),
        comment: `${post.comment.trim()}\n${articleUrl(post)}`,
      },
      null,
      2
    )
  );
  return dir;
}

const args = process.argv.slice(2);
const queue = readQueue();
const date = args.includes('--date')
  ? args[args.indexOf('--date') + 1]
  : manilaDate();
const chosen = args.includes('--all')
  ? queue
  : queue.filter(post => post.date === date);

const errors = chosen.flatMap(post => problems(post, queue));
if (errors.length) {
  console.error(errors.map(error => `❌ ${error}`).join('\n'));
  process.exit(1);
}
if (!chosen.length) console.log(`No post is queued for ${date}.`);
const dirs = chosen.map(render);
if (process.env.GITHUB_OUTPUT && !args.includes('--all')) {
  fs.appendFileSync(
    process.env.GITHUB_OUTPUT,
    `dir=${dirs[0] ? path.relative(rootDir, dirs[0]) : ''}\n`
  );
}
