/** Data written by scripts/fetch-instagram.mjs at build time; `null` means placeholders. */
export interface InstagramPost {
  permalink: string;
  caption: string;
  likeCount: number | null;
  image: string;
}

export interface InstagramData {
  username: string;
  name: string;
  followersCount: number | null;
  /** Number of posts on the account. */
  mediaCount: number | null;
  avatar: string | null;
  posts: InstagramPost[];
}

export const loadInstagramData = async (): Promise<InstagramData | null> => {
  try {
    const response = await fetch('/instagram/data.json');
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
};

export const formatCount = (count: number) => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
  .format(count)
  .toLowerCase();
