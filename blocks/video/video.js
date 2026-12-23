/*
 * Video block – one block for every video source.
 * Rows (Universal Editor model "video"): source link, poster image (optional),
 * title (optional, used as accessible name).
 *   MP4 (AEM Assets / media bus)   → <video> with controls, or a muted ambient loop
 *                                    (block option "autoplay")
 *   YouTube, Vimeo                 → poster + play button, iframe loaded on click
 *   Dynamic Media video (…/play)   → poster + play button, Adobe player on click
 *   Brightcove player URL or "bc:<accountId>:<videoId>"
 *                                  → poster + play button, Brightcove player on click
 */

const DM_PLAY = /^\/adobe\/assets\/urn:aaid:aem:[^/]+\/play/;

function brightcoveUrl(value) {
  const m = (value || '').trim().match(/^bc:(\d+):(\d+)$/);
  return m ? `https://players.brightcove.net/${m[1]}/default_default/index.html?videoId=${m[2]}` : null;
}

function embedUrl(href) {
  let url;
  try {
    url = new URL(href, window.location.href);
  } catch (e) {
    return null;
  }
  const host = url.hostname.replace(/^www\./, '');
  if (host === 'youtube.com' || host === 'youtu.be') {
    const id = host === 'youtu.be'
      ? url.pathname.slice(1)
      : url.searchParams.get('v') || url.pathname.split('/').pop();
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = url.pathname.split('/').filter(Boolean).pop();
    return `https://player.vimeo.com/video/${encodeURIComponent(id)}?autoplay=1&dnt=1`;
  }
  if (host === 'players.brightcove.net' || DM_PLAY.test(url.pathname)) {
    url.searchParams.set('autoplay', host === 'players.brightcove.net' ? 'true' : '1');
    return url.href;
  }
  return null;
}

function renderPlayer(block, src, title, poster) {
  const frame = document.createElement('div');
  frame.className = 'video-frame';
  if (poster) frame.append(poster);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'video-play';
  button.setAttribute('aria-label', `Play video: ${title}`);
  frame.append(button);
  button.addEventListener('click', () => {
    const iframe = document.createElement('iframe');
    iframe.src = src;
    iframe.title = title;
    iframe.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
    iframe.allowFullscreen = true;
    frame.replaceChildren(iframe);
    iframe.focus();
  });
  block.replaceChildren(frame);
}

function renderMp4(block, href, title, poster) {
  const video = document.createElement('video');
  video.src = href;
  video.playsInline = true;
  video.preload = 'metadata';
  const posterImg = poster?.querySelector('img');
  if (posterImg) video.poster = posterImg.currentSrc || posterImg.src;
  const ambient = block.classList.contains('autoplay')
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (ambient) {
    video.muted = true;
    video.autoplay = true;
    video.loop = true;
    video.setAttribute('aria-hidden', 'true');
  } else {
    video.controls = true;
    video.setAttribute('aria-label', title);
  }
  const frame = document.createElement('div');
  frame.className = 'video-frame';
  frame.append(video);
  block.replaceChildren(frame);
}

/**
 * loads and decorates the block
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const link = block.querySelector('a[href]');
  const poster = block.querySelector('picture');
  const cellTexts = [...block.querySelectorAll(':scope > div > div')].map((c) => c.textContent.trim());
  const shorthand = cellTexts.find((t) => brightcoveUrl(t));
  const titleEl = [...block.querySelectorAll('h1, h2, h3, h4, h5, h6, p')]
    .find((el) => !el.querySelector('a, picture') && el.textContent.trim()
      && !brightcoveUrl(el.textContent));
  const title = titleEl ? titleEl.textContent.trim() : 'Video';
  const href = brightcoveUrl(link ? link.getAttribute('href') : shorthand)
    || (link ? link.href : null);
  if (!href) return;

  if (/\.mp4(\?|$)/i.test(href)) {
    renderMp4(block, href, title, poster);
    return;
  }
  const src = embedUrl(href);
  if (src) renderPlayer(block, src, title, poster);
}
