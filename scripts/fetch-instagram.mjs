/**
 * Fetches the Instagram profile and latest posts at build time, so the access token never reaches the browser.
 * Images are downloaded into public/instagram/ because Instagram's image URLs expire.
 * Writes public/instagram/data.json; it contains `null` when the token is missing or the request fails,
 * and the Homepage then shows placeholders. Never fails the build.
 */
import { mkdir, rm, writeFile } from 'node:fs/promises';

const OUT_DIR = 'public/instagram';
const PUBLIC_PATH = '/instagram';
const API = 'https://graph.instagram.com/v27.0';
const POST_COUNT = 4;

const token = process.env.NEXT_PUBLIC_INSTAGRAM_ACCESS_TOKEN?.trim();

const writeData = (data) => writeFile(`${OUT_DIR}/data.json`, JSON.stringify(data, null, 2));

const apiGet = async (path, params) => {
  const url = new URL(API + path);
  Object.entries({ ...params, access_token: token }).forEach(([key, value]) => url.searchParams.set(key, String(value)));

  const response = await fetch(url);
  const json = await response.json().catch(() => ({}));
  if (!response.ok || json.error) throw new Error(json.error?.message ?? `HTTP ${response.status}`);
  return json;
};

const EXTENSIONS = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic' };

/** Downloads an image and returns its public path, or `null` if it can't be downloaded. */
const download = async (url, name) => {
  if (!url) return null;
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const type = response.headers.get('content-type')?.split(';')[0] ?? '';
    const fileName = `${name}.${EXTENSIONS[type] ?? 'jpg'}`;
    await writeFile(`${OUT_DIR}/${fileName}`, Buffer.from(await response.arrayBuffer()));
    return `${PUBLIC_PATH}/${fileName}`;
  } catch (error) {
    console.warn(`[instagram] Could not download ${name}: ${error.message}`);
    return null;
  }
};

await rm(OUT_DIR, { recursive: true, force: true });
await mkdir(OUT_DIR, { recursive: true });

if (!token) {
  console.log('[instagram] NEXT_PUBLIC_INSTAGRAM_ACCESS_TOKEN is not set, the Homepage will show placeholders.');
  await writeData(null);
} else {
  try {
    const profile = await apiGet('/me', { fields: 'username,name,profile_picture_url,followers_count,media_count' });
    const media = await apiGet('/me/media', {
      fields: 'id,caption,media_type,media_url,thumbnail_url,permalink,like_count',
      limit: 12,
    });

    // Newest first. Videos only have a still image in `thumbnail_url`; images and carousels (first image) use `media_url`.
    // Posts whose image can't be downloaded are skipped, and the next one is used instead.
    const posts = [];
    for (const post of media.data ?? []) {
      if (posts.length === POST_COUNT) break;

      const image = await download(post.media_type === 'VIDEO' ? post.thumbnail_url : post.media_url, `post-${posts.length + 1}`);
      if (!image) continue;

      posts.push({
        permalink: post.permalink,
        caption: post.caption ?? '',
        likeCount: typeof post.like_count === 'number' ? post.like_count : null,
        image,
      });
    }

    await writeData({
      username: profile.username,
      name: profile.name ?? '',
      followersCount: typeof profile.followers_count === 'number' ? profile.followers_count : null,
      mediaCount: typeof profile.media_count === 'number' ? profile.media_count : null,
      avatar: await download(profile.profile_picture_url, 'avatar'),
      posts,
    });
    console.log(`[instagram] Fetched @${profile.username} with ${posts.length} posts.`);
  } catch (error) {
    console.warn(`[instagram] Fetch failed (${error.message}), the Homepage will show placeholders.`);
    await writeData(null);
  }
}
