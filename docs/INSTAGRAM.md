# Instagram on the Homepage

The Homepage shows the Instagram profile (picture, username, followers) and the 4 latest posts.

The data is fetched **when the site is built**, by [`scripts/fetch-instagram.mjs`](../scripts/fetch-instagram.mjs), so the access token never reaches visitors' browsers. Post images are downloaded into the site, because Instagram's image links expire.

- The GitHub Actions workflow rebuilds the site **every Monday at 06:00 UTC**, on every push to `main`, and when run manually (**Actions → Deploy to GitHub Pages → Run workflow**).
- If the token is missing, expired or invalid, the build still succeeds and the Homepage shows placeholders. The build log then shows `[instagram] …` with the reason.

## Requirements

- The Instagram account must be a **professional** account (Business or Creator).
- A Meta app of type **Business** with the **Instagram** product, set up for **Instagram business login**.

## Get a token

1. Open your app at <https://developers.facebook.com/apps>.
2. Go to **Instagram → API setup with Instagram business login**.
3. Next to the account, click **Generate token**, log in to Instagram, and copy the token.

Tokens generated there are long-lived and valid for **60 days**.

## Save it in GitHub

Add or update the repository secret `NEXT_PUBLIC_INSTAGRAM_ACCESS_TOKEN`:

- On GitHub: **Settings → Secrets and variables → Actions → New repository secret** (or edit the existing one).
- Or from a terminal: `gh secret set NEXT_PUBLIC_INSTAGRAM_ACCESS_TOKEN --repo AnastasiTattoo/anastasitattoo.github.io` and paste the token.

Then run the workflow once so the site picks it up.

For local testing, put `NEXT_PUBLIC_INSTAGRAM_ACCESS_TOKEN=…` in `.env.local`. `npm run dev` and `npm run build` fetch the data, and `npm run instagram` fetches it alone.

## Refresh the token before it expires (every 60 days)

A valid token that is at least 24 hours old can be extended for another 60 days:

```sh
curl "https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=CURRENT_TOKEN"
```

The response contains a new `access_token`. Save it in the `NEXT_PUBLIC_INSTAGRAM_ACCESS_TOKEN` secret as above. If the token has already expired, generate a new one instead.

Set a reminder for about 50 days after each update.

## Notes

- GitHub pauses scheduled workflows in repositories with no activity for 60 days. If the feed stops updating, run the workflow manually or push a commit.
