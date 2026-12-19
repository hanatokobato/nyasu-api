import fs from 'fs/promises';
import path from 'path';
import { v2 as cloudinary } from 'cloudinary';

// Stores a picture the API made itself (SPEC-deck-image.md). In production it
// goes to Cloudinary, next to the uploaded deck photos. Locally it goes under
// files/, which express.static serves, as an uploaded photo does.

const FOLDER = 'img/decks';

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
class PhotoUploadFailed extends Error {
  name = 'PhotoUploadFailed';
}

// The deck's name as part of a file name: plain letters (đ as d), lower case,
// each run of other characters turned into one '-', at most 60 characters.
const slug = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

// The photo's https URL, as multer-storage-cloudinary gives an upload. The SDK
// ends an upload that hangs after 60 s, so one deck can't hold the queue
// longer.
const upload = (bytes: Buffer, publicId: string) =>
  new Promise<string>((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        { folder: FOLDER, resource_type: 'image', public_id: publicId },
        (err, result) =>
          err || !result?.secure_url
            ? reject(new PhotoUploadFailed())
            : resolve(result.secure_url)
      )
      .end(bytes);
  });

// Resolves to the value for the deck's photo, in the form an upload gets.
// Cloudinary reads the format from the bytes, so its public id has no
// extension.
const storeDeckPhoto = async (bytes: Buffer, name: string): Promise<string> => {
  const id = `${Date.now()}-ai-${slug(name)}`;
  if (production) return upload(bytes, id);
  const file = `${id}.jpg`;
  await fs.mkdir(path.join('files', FOLDER), { recursive: true });
  await fs.writeFile(path.join('files', FOLDER, file), bytes);
  return `${FOLDER}/${file}`;
};

export { storeDeckPhoto };
