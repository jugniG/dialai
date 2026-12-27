import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import {
  UPLOAD_LIMIT_PER_DAY,
  UPLOAD_MAX_BYTES,
} from '@dialsite/shared'
import { env } from '#/env'
import { groq, groqConfigured } from '#/server/integrations/groq'
import { downloadTwilioMedia } from '#/server/integrations/twilio-sms'
import { notifyBuilderUpload } from '#/server/bridge/service'
import { publishSiteEvent } from '#/server/events/bus'
import { siteUploadsDir } from '#/server/projects/paths'
import type { Site } from '#/server/sites/service'

const DAY_MS = 24 * 60 * 60 * 1000

export type SavedPhoto = { file: string; caption: string }

export type UploadResult = {
  saved: SavedPhoto[]
  skipped: string[]
}

async function uploadedToday(directory: string): Promise<number> {
  try {
    const names = await fs.readdir(directory)
    const since = Date.now() - DAY_MS
    let count = 0
    for (const name of names) {
      if (!name.endsWith('.jpg')) continue
      const stat = await fs.stat(path.join(directory, name))
      if (stat.mtimeMs >= since) count += 1
    }
    return count
  } catch {
    return 0
  }
}

async function captionImage(jpeg: Buffer): Promise<string> {
  if (!groqConfigured()) return 'photo'
  try {
    const response = await groq().chat.completions.create({
      model: env.GROQ_VISION_MODEL,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'In six words or fewer, describe this photo for a small business website. No punctuation.',
            },
            {
              type: 'image_url',
              image_url: {
                url: `data:image/jpeg;base64,${jpeg.toString('base64')}`,
              },
            },
          ],
        },
      ],
      max_completion_tokens: 32,
      temperature: 0.2,
    })
    const text = response.choices[0]?.message?.content?.trim()
    return text ? text.replace(/[\n.]+$/, '').slice(0, 80) : 'photo'
  } catch (error) {
    console.error('[uploads] caption failed:', error)
    return 'photo'
  }
}

async function processImages(
  site: Site,
  sources: Array<{ buffer: Buffer; label: string }>,
): Promise<UploadResult> {
  const directory = siteUploadsDir(site.id)
  await fs.mkdir(directory, { recursive: true })

  const used = await uploadedToday(directory)
  const room = UPLOAD_LIMIT_PER_DAY - used
  if (room <= 0) {
    throw new Error(
      `You have already sent ${UPLOAD_LIMIT_PER_DAY} photos today. Try again tomorrow.`,
    )
  }

  const saved: SavedPhoto[] = []
  const skipped: string[] = []

  for (const source of sources.slice(0, room)) {
    if (source.buffer.byteLength > UPLOAD_MAX_BYTES) {
      skipped.push(`${source.label} is larger than 10 MB`)
      continue
    }

    try {
      const jpeg = await sharp(source.buffer)
        .rotate()
        .resize(2000, 2000, { fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 82, mozjpeg: true })
        .toBuffer()

      const file = `upload-${Date.now()}-${saved.length + 1}.jpg`
      await fs.writeFile(path.join(directory, file), jpeg)
      const caption = await captionImage(jpeg)
      saved.push({ file, caption })
    } catch (error) {
      console.error('[uploads] could not process an image:', error)
      skipped.push(`${source.label} could not be read as an image`)
    }
  }

  if (saved.length === 0) {
    throw new Error(
      skipped[0] ?? 'No photos could be saved. Send JPG, PNG, WebP or HEIC images.',
    )
  }

  publishSiteEvent({
    siteId: site.id,
    kind: 'upload',
    message: `${saved.length} photo${saved.length === 1 ? '' : 's'} uploaded.`,
  })
  publishSiteEvent({
    siteId: site.id,
    kind: 'voice',
    message:
      saved.length === 1
        ? 'The caller uploaded a photo. It is being added to the site. Tell them you have it and are placing it now.'
        : `The caller uploaded ${saved.length} photos. They are being added to the site. Tell them you have them and are placing them now.`,
  })

  await notifyBuilderUpload(site, saved)

  return { saved, skipped }
}

export async function saveUploads(
  site: Site,
  files: File[],
): Promise<UploadResult & { siteId: string }> {
  const sources: Array<{ buffer: Buffer; label: string }> = []
  const skipped: string[] = []

  for (const file of files) {
    if (!file.type.startsWith('image/')) {
      skipped.push(`${file.name || 'A file'} is not an image`)
      continue
    }
    if (file.size > UPLOAD_MAX_BYTES) {
      skipped.push(`${file.name} is larger than 10 MB`)
      continue
    }
    sources.push({
      buffer: Buffer.from(await file.arrayBuffer()),
      label: file.name || 'photo',
    })
  }

  if (sources.length === 0) {
    throw new Error(skipped[0] ?? 'Choose at least one photo.')
  }

  const result = await processImages(site, sources)
  return {
    saved: result.saved,
    skipped: [...skipped, ...result.skipped],
    siteId: site.id,
  }
}

export async function saveRemoteImages(
  site: Site,
  mediaUrls: string[],
): Promise<UploadResult> {
  const sources: Array<{ buffer: Buffer; label: string }> = []
  let index = 0
  for (const url of mediaUrls) {
    index += 1
    const media = await downloadTwilioMedia(url, UPLOAD_MAX_BYTES)
    if (!media) continue
    sources.push({ buffer: media.buffer, label: `texted photo ${index}` })
  }

  if (sources.length === 0) {
    throw new Error('The photos in that text could not be downloaded')
  }
  return processImages(site, sources)
}
