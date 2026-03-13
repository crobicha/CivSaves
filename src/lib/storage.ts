import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'crypto';

const client = new S3Client({
  region: process.env.STORAGE_REGION ?? 'auto',
  endpoint: process.env.STORAGE_ENDPOINT,
  forcePathStyle: !!process.env.STORAGE_ENDPOINT, // required for MinIO and R2
  credentials: {
    accessKeyId: process.env.STORAGE_ACCESS_KEY_ID!,
    secretAccessKey: process.env.STORAGE_SECRET_ACCESS_KEY!,
  },
});

const BUCKET = process.env.STORAGE_BUCKET!;
const PUBLIC_URL = process.env.STORAGE_PUBLIC_URL!;

/** Upload a raw save file buffer. Returns the object key. */
export async function uploadSaveFile(
  buffer: Buffer,
  originalFilename: string,
  userId: string,
): Promise<string> {
  const ext = originalFilename.endsWith('.Civ5Save') ? '.Civ5Save' : '.bin';
  const key = `saves/${userId}/${randomUUID()}${ext}`;

  await client.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: buffer,
      ContentType: 'application/octet-stream',
      ContentDisposition: `attachment; filename="${encodeURIComponent(originalFilename)}"`,
      Metadata: {
        'original-filename': originalFilename,
        'uploaded-by': userId,
      },
    }),
  );

  return key;
}

/** Delete a stored save file. */
export async function deleteSaveFile(key: string): Promise<void> {
  await client.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
}

/** Generate a short-lived presigned download URL (1 hour). */
export async function getDownloadUrl(key: string): Promise<string> {
  return getSignedUrl(
    client,
    new GetObjectCommand({ Bucket: BUCKET, Key: key }),
    { expiresIn: 3600 },
  );
}

/** Public CDN URL for a key (only works if bucket/object is publicly readable). */
export function publicUrl(key: string): string {
  return `${PUBLIC_URL}/${key}`;
}
