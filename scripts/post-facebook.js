#!/usr/bin/env node
/**
 * Publishes a post made by social-queue.js on the BetterLapuLapu Page.
 *
 *   node scripts/post-facebook.js <dir>            publish it now
 *   node scripts/post-facebook.js <dir> --dry-run  show what would go out
 *   node scripts/post-facebook.js --check          test the sign-in
 *
 * The link to the article goes in the Page's first comment, right after the
 * post. If only that fails, a new run won't add it: do it by hand.
 *
 * Needs FACEBOOK_PAGE_ID and FACEBOOK_PAGE_TOKEN. It imports no npm packages,
 * so nobody else's code runs beside the token. It never posts the same caption
 * twice: it reads the Page's latest posts first, and stops if it can't.
 */

import fs from 'fs';
import path from 'path';

const GRAPH = process.env.FACEBOOK_GRAPH_URL || 'https://graph.facebook.com';
const VERSION = 'v26.0';

const args = process.argv.slice(2);
const dir = args.find(arg => !arg.startsWith('--'));
const { FACEBOOK_PAGE_ID: pageId, FACEBOOK_PAGE_TOKEN: token } = process.env;

const squash = text => (text || '').replace(/\s+/g, ' ').trim();

async function graph(endpoint, options = {}) {
  const response = await fetch(`${GRAPH}/${VERSION}/${endpoint}`, {
    ...options,
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(60_000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.error) {
    const { message = response.statusText, code } = data.error || {};
    throw new Error(
      `Facebook refused ${endpoint}: ${message} (${code ?? response.status})`
    );
  }
  return data;
}

async function main() {
  const post = dir
    ? JSON.parse(fs.readFileSync(path.join(dir, 'post.json'), 'utf8'))
    : null;

  if (args.includes('--dry-run')) {
    console.log(
      `${post.date} ${post.slug}\n\n${post.caption}\n\nAlt: ${post.alt}\n\nComment: ${post.comment}`
    );
    return;
  }
  if (!pageId || !token) {
    throw new Error('Set FACEBOOK_PAGE_ID and FACEBOOK_PAGE_TOKEN');
  }
  if (args.includes('--check')) {
    const page = await graph(`${pageId}?fields=name`);
    await graph(`${pageId}/posts?fields=message&limit=1`);
    console.log(`Signed in to ${page.name}. This doesn't test posting itself.`);
    // What kind of token it is and what it may do; never the token itself
    const me = await graph('me?fields=id');
    console.log(
      me.id === pageId
        ? 'Token type: Page (right)'
        : 'Token type: not this Page (wrong: use the Page token)'
    );
    try {
      const { data } = await graph(`debug_token?input_token=${token}`);
      const scopes = data.scopes || [];
      for (const scope of [
        'pages_show_list',
        'pages_read_engagement',
        'pages_manage_posts',
        'pages_manage_engagement',
      ]) {
        console.log(`${scopes.includes(scope) ? 'yes' : 'MISSING'}  ${scope}`);
      }
      console.log(
        data.expires_at
          ? `Expires ${new Date(data.expires_at * 1000).toISOString()}`
          : 'Does not expire'
      );
    } catch {
      console.log("Facebook didn't say which permissions the token has.");
    }
    return;
  }
  if (!post) throw new Error('Name the folder that holds post.json');

  const recent = await graph(`${pageId}/posts?fields=message&limit=50`);
  const already = recent.data.find(
    item => squash(item.message) === squash(post.caption)
  );
  if (already) {
    console.log(`Already on the Page as ${already.id}; nothing posted.`);
    return;
  }

  const form = new FormData();
  form.append('caption', post.caption);
  form.append('alt_text_custom', post.alt);
  form.append(
    'source',
    new Blob([fs.readFileSync(path.join(dir, 'image.png'))], {
      type: 'image/png',
    }),
    `${post.slug}.png`
  );
  // Not retried: after a timeout the post may still have gone out
  const result = await graph(`${pageId}/photos`, {
    method: 'POST',
    body: form,
  });
  console.log(
    `Posted ${post.slug}: https://www.facebook.com/${result.post_id}`
  );

  if (post.comment) {
    try {
      await graph(`${result.post_id}/comments`, {
        method: 'POST',
        body: new URLSearchParams({ message: post.comment }),
      });
      console.log('Added the link as a comment.');
    } catch (error) {
      throw new Error(
        `The post is up, but the comment with the link failed. Add it by hand:\n${post.comment}\n${error.message}`
      );
    }
  }
}

main().catch(error => {
  console.error(`❌ ${error.message}`);
  process.exit(1);
});
