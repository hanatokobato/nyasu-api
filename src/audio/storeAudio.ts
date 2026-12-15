import fs from 'fs/promises';
import path from 'path';
import { v2 as cloudinary } from 'cloudinary';

// Stores audio the API made itself (SPEC-word-audio.md): a dictionary
// recording or a voice file. In production it goes to Cloudinary, next to the
// uploaded audio. Locally it goes under files/, which express.static serves,
// as an uploaded file does.

interface StoreOptions {
  source: 'merriam-webster' | 'ai';
  word: string;
  ext: 'mp3' | 'wav';
}

// The attachment's file fields, in the form an upload gets.
interface StoredFile {
  alt: string;
  file_url: string;
}

const FOLDER = 'audio/cards';

const production = process.env.NODE_ENV === 'production';
if (production) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_NAME,
    api_key: process.env.CLOUDINARY_KEY,
    api_secret: process.env.CLOUDINARY_SECRET,
  });
}

// The queue logs only an error's name, so Cloudinary's answer stays out of
// the log.
class AudioUploadFailed extends Error {
  name = 'AudioUploadFailed';
}

// The word as part of a file name: lower case, each run of other characters
// turned into one '-', at most 60 characters.
const slug = (word: string) =>
  word.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60);

// Cloudinary keeps audio as 'video'. The attachment gets the public id and the
// https URL, as multer-storage-cloudinary gives an upload.
const upload = (bytes: Buffer, publicId: string) =>
  new Promise<StoredFile>((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        { folder: FOLDER, resource_type: 'video', public_id: publicId },
        (err, result) =>
          err || !result
            ? reject(new AudioUploadFailed())
            : resolve({ alt: result.public_id, file_url: result.secure_url })
      )
      .end(bytes);
  });

const storeAudio = async (
  bytes: Buffer,
  { source, word, ext }: StoreOptions
): Promise<StoredFile> => {
  const name = `${Date.now()}-${source}-${slug(word)}`;
  if (production) return upload(bytes, name);
  const file = `${name}.${ext}`;
  await fs.mkdir(path.join('files', FOLDER), { recursive: true });
  await fs.writeFile(path.join('files', FOLDER, file), bytes);
  return { alt: file, file_url: `${FOLDER}/${file}` };
};

export type { StoreOptions };
export { storeAudio };
