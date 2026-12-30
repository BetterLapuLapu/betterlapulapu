---
name: reels
description: Make short vertical BetterLapuLapu videos (Facebook Reels, about 15 seconds) in Cebuano with Remotion, from script to MP4. Use whenever someone asks for a reel, a short video, an animated or video version of a post, or a script or hook for one.
---

# Reels

Read `reels/README.md` first and follow it: it has the script outline, the
brand look, the commands, the checks and the music rule.

Rules that always apply:

- **On brand.** Build every reel inside `Frame` from `reels/src/Frame.tsx`:
  blue gradient, flag sun, logo, yellow bar, Arimo. Use nothing from other
  projects.
- **Service, not politics,** and **no medical advice**: see "Rules that always
  apply" in the `social-graphics` skill. Only facts from the `source` article.
- **Cebuano text on screen, no voice-over** until there is a real Cebuano
  speaker to record it. It must make sense on mute.
- **Music only from Meta's Sound Collection,** and never committed to git.
- **City matters go to the city.** Never tell viewers to contact BetterLapuLapu
  about a government service. Name the office.

Steps:

1. Read the article. Write ten hooks, keep the best, then write the script.
2. Copy a file in `social/reels/` and fill in `props`.
3. Render the stills and look at every one with the Read tool.
4. Render once, look at frames from the whole video, then send it with its
   caption. Don't post it: the publisher only handles pictures for now.
