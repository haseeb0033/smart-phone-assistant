import { getSafeWebsiteByName, normalizeSafeWebsiteUrl } from './safeWebsites.js';

function getSafeWebsiteUrl(details) {
  const rawUrl = typeof details?.url === 'string' ? details.url.trim() : '';
  if (rawUrl) return normalizeSafeWebsiteUrl(rawUrl)?.href || '';

  const website = getSafeWebsiteByName(details?.app);
  return website?.url || '';
}

function websiteName(url) {
  if (url.includes('youtube')) return 'YouTube';
  if (url.includes('whatsapp')) return 'WhatsApp';
  return 'website';
}

export function executeBrowserAction(action) {
  const details = action?.details || {};

  if (action?.type === 'CALL_CONTACT') {
    if (!details.phoneNumber) {
      return { status: 'error', message: 'A phone number is required before I can open the phone dialer.' };
    }

    window.location.href = `tel:${details.phoneNumber}`;
    return { status: 'pending', message: 'Opening your phone dialer...' };
  }

  if (action?.type === 'SEND_SMS' || action?.type === 'SEND_MESSAGE') {
    if (!details.phoneNumber) {
      return { status: 'error', message: 'A phone number is required before I can open the messaging app.' };
    }

    const message = typeof details.message === 'string' ? details.message : '';
    const smsUrl = `sms:${details.phoneNumber}?body=${encodeURIComponent(message)}`;
    window.location.href = smsUrl;
    return { status: 'pending', message: 'Opening your messaging app. Please review and press Send.' };
  }

  if (action?.type === 'SEND_WHATSAPP') {
    if (!details.phoneNumber) {
      return { status: 'error', message: 'A phone number is required before I can open WhatsApp.' };
    }

    const message = typeof details.message === 'string' ? details.message : '';
    const whatsappUrl = `https://wa.me/${details.phoneNumber.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
    const safeWhatsappUrl = normalizeSafeWebsiteUrl(whatsappUrl)?.href;
    if (!safeWhatsappUrl) return { status: 'error', message: 'The WhatsApp message link could not be validated.' };
    const openedWindow = window.open(safeWhatsappUrl, '_blank', 'noopener,noreferrer');
    if (!openedWindow) {
      return {
        status: 'blocked',
        message: 'Your browser blocked the WhatsApp tab. Use Open to continue.',
        fallbackUrl: safeWhatsappUrl,
        fallbackLabel: 'Open WhatsApp',
      };
    }
    return { status: 'pending', message: 'Opening WhatsApp with your message. Please review and press Send.' };
  }

  if (action?.type === 'SEARCH') {
    const query = typeof details.query === 'string' ? details.query.trim() : '';
    if (!query) return { status: 'error', message: 'A search query is required.' };

    window.open(`https://www.google.com/search?q=${encodeURIComponent(query)}`, '_blank', 'noopener,noreferrer');
    return { status: 'opened', message: 'Opening your search results in a new tab.' };
  }

  if (action?.type === 'OPEN_WEBSITE' || action?.type === 'OPEN_APP') {
    const url = getSafeWebsiteUrl(details);
    if (!url) return { status: 'error', message: 'That website is not available through this safe browser action.' };

    const openedWindow = window.open(url, '_blank', 'noopener,noreferrer');
    if (!openedWindow) {
      return {
        status: 'blocked',
        message: 'Your browser blocked the new tab. Use Open to continue.',
        fallbackUrl: url,
        fallbackLabel: `Open ${websiteName(url)}`,
      };
    }
    return { status: 'opened', message: `Opening ${websiteName(url)}.` };
  }

  if (action?.type === 'SET_REMINDER') {
    return { status: 'info', message: 'Browser reminders are not available yet. A future Android app can schedule this reminder.' };
  }

  return { status: 'info', message: 'This action is planned but does not have a browser action available yet.' };
}
