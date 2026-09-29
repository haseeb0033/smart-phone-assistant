const SAFE_WEBSITES = [
  { name: 'YouTube', url: 'https://www.youtube.com', hosts: ['www.youtube.com', 'youtube.com', 'm.youtube.com'], paths: ['/'] },
  { name: 'WhatsApp', url: 'https://web.whatsapp.com', hosts: ['web.whatsapp.com', 'www.whatsapp.com'], paths: ['/'] },
  { name: 'WhatsApp', url: 'https://web.whatsapp.com', hosts: ['wa.me'], paths: [], pathPattern: /^\/\d+$/ },
  { name: 'TikTok', url: 'https://www.tiktok.com', hosts: ['www.tiktok.com', 'tiktok.com'], paths: ['/'] },
  { name: 'Google', url: 'https://www.google.com', hosts: ['www.google.com', 'google.com'], paths: ['/', '/search'] },
  { name: 'Instagram', url: 'https://www.instagram.com', hosts: ['www.instagram.com', 'instagram.com'], paths: ['/'] },
  { name: 'Facebook', url: 'https://www.facebook.com', hosts: ['www.facebook.com', 'facebook.com'], paths: ['/'] },
];

function normalizePath(pathname) {
  const path = pathname.toLowerCase().replace(/\/+$/, '');
  return path || '/';
}

export function normalizeSafeWebsiteUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null;

  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:') return null;

    const website = SAFE_WEBSITES.find((entry) => entry.hosts.includes(url.hostname.toLowerCase()));
    const normalizedPath = normalizePath(url.pathname);
    if (!website || (!website.paths.includes(normalizedPath) && !website.pathPattern?.test(normalizedPath))) return null;

    url.hostname = url.hostname.toLowerCase();
    url.pathname = normalizedPath;
    url.hash = '';
    return url;
  } catch {
    return null;
  }
}

export function getSafeWebsiteByName(name) {
  if (typeof name !== 'string') return null;
  const normalizedName = name.trim().toLowerCase().replace(/[\s_-]+/g, '');
  const aliases = { yt: 'youtube', whatsap: 'whatsapp', whatsapp: 'whatsapp' };
  const lookupName = aliases[normalizedName] || normalizedName;
  return SAFE_WEBSITES.find((entry) => entry.name.toLowerCase() === lookupName) || null;
}

export function isSafeWebsiteUrl(value) {
  return Boolean(normalizeSafeWebsiteUrl(value));
}
