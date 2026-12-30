# Reels

Short vertical videos for the BetterLapuLapu Facebook Page, made with
[Remotion](https://www.remotion.dev). They have their own `package.json`, so
the site's build never installs any of this.

```bash
cd reels && npm install
npm run render -- bakuna-sa-bata --stills   # look at a few frames first
npm run render -- bakuna-sa-bata            # out/reels/bakuna-sa-bata.mp4
npm run studio                              # preview while you edit
```

Remotion is free for individuals and small teams. Check
[its licence](https://www.remotion.dev/license) if a larger organization takes
this over.

## Make a reel

1. **Pick one article and one idea.** Read the article in `content/`. The rules
   in `social/README.md` apply: service and not politics, no medical advice,
   only facts from the article. Use nothing from other projects.
2. **Write the script first**, in Cebuano, about 15 seconds and 35 words:

   | Seconds  | What it does                                                       |
   | -------- | ------------------------------------------------------------------ |
   | 0 to 2   | The hook: the viewer's own situation, in six words or fewer        |
   | 2 to 9   | The offer: what it is, that it's free if it is, the day and time   |
   | 9 to 12  | What to do: where to go and what to bring                          |
   | 12 to 15 | `betterlapulapu.org`, and that this isn't an official city website |

   Write about ten hooks and keep the best. Don't use words that expire, such
   as "ugma" (tomorrow): people see a reel for weeks. No voice-over for now, so
   it must make sense on mute.

3. **Copy a file in `social/reels/`** and fill in `props`. `source` is the
   article, and `check` lists the seconds with the most on screen.
4. **Render the stills and look at each one.** Nothing cut off, nothing in the
   top 250 or bottom 400 pixels, each line readable in the time it has.
5. **Render the video once**, then watch it all the way through, with the sound on
   if it has music.

## Stay on brand

Every reel sits in `Frame` from `src/Frame.tsx`: the blue gradient (or white
with a blue strip), the turning flag sun, the logo, the yellow bar and the site
address. Lettering is Arimo, in sentence case. Yellow marks the one thing to
remember. Red is only for real alerts. The colours in
`src/brand.ts` match `scripts/lib/brand.js`; change both together.

## Templates

`offer` is for anything the city provides: the main word is painted on, then
the day and hours, where to go and what to bring. For another kind of story,
add a component in `src/` that uses `Frame`, and a `Composition` in
`src/Root.tsx`.

## Music

Use only [Meta's Sound Collection](https://www.facebook.com/sound/collection/).
Download five or six tracks once and put them in `reels/public/music/`. Reels
take turns with them, in the order of their file names. To choose one yourself,
name it in the reel's `props`:

```yaml
music: name-of-the-track.mp3
```

Tracks stay on your computer: `public/music/` is ignored by git, because this
repository is public and the tracks aren't ours to share. Post a reel with one
of these tracks only on Facebook and Instagram. With no tracks there, the reel
is silent.
