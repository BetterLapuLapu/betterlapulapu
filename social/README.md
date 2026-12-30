# Daily Facebook posts

Each file in `queue/` is one post: `<date>-<slug>.yaml`. The **Facebook post**
workflow publishes the file dated today at about 5:23 PM Philippine time, with
its graphic attached and no link in the caption. The Page then adds the article's link as the first comment. **There is no approval step
after a file is on `main`.** A day without a file has no post, and a missed day
isn't caught up: change the file's date to use it.

```bash
npm run social:check   # check and render every post into out/queue/
npm run social:today   # only today's
```

To cancel a post, delete its file from `main` before its time. How to write
one, and which design to pick, is in
`.claude/skills/social-graphics/SKILL.md`.

## Rules

- **Service, not politics.** Talk to residents about what they need and where
  to get it. No politicians, parties, elections, praise or blame. The check
  refuses a list of political words, but it can't judge tone.
- **No medical advice.** No diagnosis, prognosis or treatment advice, and
  nothing that judges how serious a symptom is. Send people to a health
  professional or the city's facility.
- **Only facts from the `source` article.**

## Set up Facebook once

You need full control of the BetterLapuLapu Page.

1. In [Meta for Developers](https://developers.facebook.com/apps/), create an
   app with the use case for managing a Page. Add the permissions
   `pages_show_list`, `pages_read_engagement`, `pages_manage_posts` and
   `pages_manage_engagement` (for the comment with the link). Enter
   `https://betterlapulapu.org/privacy` as its privacy policy. Then
   publish the app, or only people with a role in it will see the posts.
2. Get a long-lived **Page** access token for the BetterLapuLapu Page only.
   Meta explains how in
   [Long-lived access tokens](https://developers.facebook.com/docs/facebook-login/guides/access-tokens/get-long-lived).
3. In the GitHub repository, open **Settings > Environments** and create
   `facebook`. Limit its deployment branches to `main` before adding anything.
4. In that environment, add the secret `FACEBOOK_PAGE_TOKEN` and the variable
   `FACEBOOK_PAGE_ID`. Never paste the token into a chat, an issue or a file.
5. Under **Actions > Facebook post > Run workflow**, tick the box that only
   tests the sign-in.

Until the token is there, the workflow posts nothing and says so.
