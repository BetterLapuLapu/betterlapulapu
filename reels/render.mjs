#!/usr/bin/env node
/**
 * Renders a reel from social/reels/<slug>.yaml to out/reels/<slug>.mp4.
 *
 *   npm run render -- <slug>            the video
 *   npm run render -- <slug> --stills   a few frames to check first
 *
 * Remotion downloads its own browser the first time. Set REEL_BROWSER to use
 * one that is already there.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import yaml from 'js-yaml';
import { bundle } from '@remotion/bundler';
import {
  renderMedia,
  renderStill,
  selectComposition,
} from '@remotion/renderer';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.dirname(here);
const args = process.argv.slice(2);
const slug = args.find(arg => !arg.startsWith('--'));
if (!slug) {
  console.error('Usage: npm run render -- <slug> [--stills]');
  process.exit(1);
}

const spec = yaml.load(
  fs.readFileSync(path.join(root, 'social/reels', `${slug}.yaml`), 'utf8')
);
const outDir = path.join(root, 'out/reels');
fs.mkdirSync(outDir, { recursive: true });

const browserExecutable = process.env.REEL_BROWSER || null;

// Tracks take turns: each reel gets the next one, in the order of its file name
const musicDir = path.join(here, 'public/music');
const tracks = fs.existsSync(musicDir)
  ? fs
      .readdirSync(musicDir)
      .filter(file => /\.(mp3|m4a|wav)$/i.test(file))
      .sort()
  : [];
const reels = fs
  .readdirSync(path.join(root, 'social/reels'))
  .filter(file => file.endsWith('.yaml'))
  .sort();
const music =
  spec.props.music ||
  tracks[reels.indexOf(`${slug}.yaml`) % (tracks.length || 1)];
if (!music) console.log('No track in reels/public/music, so it is silent.');
const inputProps = { ...spec.props, ...(music ? { music } : {}) };
const serveUrl = await bundle({ entryPoint: path.join(here, 'src/index.ts') });
const composition = await selectComposition({
  serveUrl,
  id: spec.template,
  inputProps,
  browserExecutable,
});

if (args.includes('--stills')) {
  for (const second of spec.check) {
    const output = path.join(outDir, `${slug}-${second}s.png`);
    await renderStill({
      serveUrl,
      composition,
      inputProps,
      browserExecutable,
      frame: Math.round(second * composition.fps),
      output,
    });
    console.log(output);
  }
} else {
  const outputLocation = path.join(outDir, `${slug}.mp4`);
  await renderMedia({
    serveUrl,
    composition,
    inputProps,
    browserExecutable,
    codec: 'h264',
    crf: 18,
    imageFormat: 'jpeg',
    jpegQuality: 92,
    outputLocation,
  });
  console.log(outputLocation);
}
