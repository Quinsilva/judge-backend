/**
 * Permanently stores submission media in Firebase Storage.
 *
 * Discord attachment URLs are signed and expire roughly 24 hours after they
 * are issued, so anything the public site shows must be re-hosted. This is
 * called from the approve route, before the status flips to 'approved', so a
 * submission is never publicly visible with a dead link.
 *
 * If the copy fails the approval is aborted: a visible broken card is worse
 * than a submission that stays pending for another try.
 */

import { storage } from '../firebase/admin.js';

const EXTENSIONS = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov'
};

function extensionFor(contentType, fileName) {
  const fromType = EXTENSIONS[(contentType || '').toLowerCase()];
  if (fromType) return fromType;

  const fromName = /\.([a-z0-9]+)$/i.exec(fileName || '');
  if (fromName) return fromName[1].toLowerCase();

  return 'bin';
}

/**
 * Downloads every attachment of a submission and uploads it to
 * media/{guildId}/{submissionId}/{index}.{ext}.
 *
 * @return {Promise<{urls: string[], meta: object[]}>} permanent URLs plus
 *   the attachment metadata to store alongside them.
 */
export async function persistSubmissionMedia(guildId, submissionId, submission) {
  const urls = Array.isArray(submission.attachmentUrls)
    ? submission.attachmentUrls
    : [];
  const meta = Array.isArray(submission.attachmentMeta)
    ? submission.attachmentMeta
    : [];

  const permanentUrls = [];
  const permanentMeta = [];

  for (let index = 0; index < urls.length; index += 1) {
    const sourceUrl = urls[index];
    if (typeof sourceUrl !== 'string' || !sourceUrl) continue;

    const attachment = meta[index] || {};
    const response = await fetch(sourceUrl);

    if (!response.ok) {
      throw new Error(
        `Could not download attachment ${index} (HTTP ${response.status})`
      );
    }

    const contentType =
      response.headers.get('content-type') ||
      attachment.contentType ||
      'application/octet-stream';

    const buffer = Buffer.from(await response.arrayBuffer());
    const ext = extensionFor(contentType, attachment.name);
    const path = `media/${guildId}/${submissionId}/${index}.${ext}`;

    const file = storage.file(path);
    await file.save(buffer, {
      metadata: {
        contentType,
        // Long-lived because these are the public wall's images.
        cacheControl: 'public, max-age=31536000, immutable'
      },
      resumable: false
    });

    // Best effort: the bucket may already be public. The download URL is
    // signed by the Admin SDK either way, so a failure here is not fatal.
    await file.makePublic().catch(() => null);

    let url;
    try {
      const [signed] = await file.getSignedUrl({
        action: 'read',
        expires: Date.now() + 100 * 365 * 24 * 60 * 60 * 1000
      });
      url = signed;
    } catch {
      url = `https://storage.googleapis.com/${storage.name}/${path}`;
    }

    permanentUrls.push(url);
    permanentMeta.push({
      name: attachment.name || `attachment-${index + 1}.${ext}`,
      contentType,
      size: buffer.length
    });
  }

  return { urls: permanentUrls, meta: permanentMeta };
}
