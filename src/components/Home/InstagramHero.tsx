'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BadgeCheckIcon, BookIcon, ChatIcon, InstagramIcon } from '@/components/Icons/Icons';
import { INSTAGRAM_URL, ROUTES } from '@/lib/constants';
import { formatCount, loadInstagramData, type InstagramData } from '@/lib/instagram';
import { usePages } from '@/store/DataStore';
import styles from './Home.module.scss';

const PLACEHOLDER_TILES = 4;

function InstagramFeed({ data }: { data: InstagramData | null }) {
  const username = data?.username ?? 'anastasi.tattoo';
  const followers = data?.followersCount != null ? `${formatCount(data.followersCount)} followers` : '— followers';

  return (
    <div className={styles.feedCard}>
      <div className={styles.feedProfile}>
        <div className={styles.feedIdentity}>
          {data?.avatar ? (
            <img className={styles.avatar} src={data.avatar} alt="" />
          ) : (
            <span className={`${styles.avatar} ${styles.avatarPlaceholder}`} aria-hidden="true">A</span>
          )}
          <div className={styles.feedNames}>
            <span className={styles.feedUsername}>{username}</span>
            <span className={styles.feedMeta}>Fine-line tattoo artist • {followers}</span>
          </div>
        </div>
        <a className={styles.followButton} href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
          Follow
        </a>
      </div>

      <div className={styles.feedGrid}>
        {data?.posts.length
          ? data.posts.map((post) => (
            <a key={post.permalink} className={styles.feedTile} href={post.permalink} target="_blank" rel="noopener noreferrer">
              <img src={post.image} alt={post.caption || `Instagram post by @${username}`} />
              <span className={styles.feedTileOverlay}>
                <span className={styles.feedTileCaption}>{post.caption.split('\n')[0]}</span>
                {post.likeCount != null && <span className={styles.feedTileLikes}>{formatCount(post.likeCount)} ♥</span>}
              </span>
            </a>
          ))
          : Array.from({ length: PLACEHOLDER_TILES }, (_, index) => (
            <a
              key={index}
              className={`${styles.feedTile} ${styles.feedTilePlaceholder}`}
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open @anastasi.tattoo on Instagram"
            >
              <InstagramIcon />
              <span>@anastasi.tattoo</span>
            </a>
          ))}
      </div>
    </div>
  );
}

export default function InstagramHero() {
  // `undefined` while loading; `null` when there's no Instagram data (placeholders).
  const [instagram, setInstagram] = useState<InstagramData | null>();
  const { data: pages } = usePages();
  const pageCount = pages?.length;

  useEffect(() => {
    loadInstagramData().then(setInstagram);
  }, []);

  const postCount = instagram?.mediaCount;

  return (
    <section className={`${styles.section} ${styles.hero}`}>
      <div className={styles.heroGrid}>
        <div className={styles.heroText}>
          <span className={styles.eyebrow}>
            <BadgeCheckIcon />
            Fine-Line &amp; Illustrative Tattoo Studio
          </span>
          <h1 className={styles.heroTitle}>Fine-line ink, drawn to stay forever</h1>
          <p className={styles.heroParagraph}>
            Delicate botanical, celestial, and miniature tattoos crafted in small studio sessions. Browse available sketches
            in the sketchbook or follow daily healed work and booking drops on Instagram.
          </p>
          <div className={styles.heroActions}>
            <Link className={`${styles.button} ${styles.primary}`} href={ROUTES.BOOK}>
              <BookIcon />
              Explore Sketchbook
            </Link>
            <a className={`${styles.button} ${styles.outline}`} href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
              <ChatIcon />
              Contant via Instagram DM
            </a>
          </div>
          <dl className={styles.stats}>
            <div className={styles.stat}>
              <dt className={styles.statLabel}>Instagram posts</dt>
              <dd className={styles.statValue}>{postCount != null ? formatCount(postCount) : '—'}</dd>
            </div>
            <div className={styles.stat}>
              <dt className={styles.statLabel}>Sketchbook pages</dt>
              <dd className={styles.statValue}>{pageCount ?? '—'}</dd>
            </div>
          </dl>
        </div>

        <div className={styles.heroFeed}>
          {/* Placeholders are shown while loading too, so the layout doesn't jump. */}
          <InstagramFeed data={instagram ?? null} />
        </div>
      </div>
    </section>
  );
}
