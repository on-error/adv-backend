import { v2 as cloudinary } from 'cloudinary';
import { Readable } from 'stream';

if (
  !process.env.CLOUDINARY_CLOUD_NAME ||
  !process.env.CLOUDINARY_API_KEY ||
  !process.env.CLOUDINARY_API_SECRET
) {
  throw new Error(
    'CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET are required'
  );
}

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const bufferToStream = (buffer: Buffer): Readable => {
  const stream = new Readable();
  stream.push(buffer);
  stream.push(null);
  return stream;
};

export const uploadPrivateFile = async (fileBuffer: Buffer) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        resource_type: 'raw', // Use 'raw' for non-image files like PDFs
        folder: 'ecom_pdf',
        type: 'private',
      },
      (error, result) => {
        if (error) {
          console.error('Cloudinary upload error:', error);
          return reject(error);
        }
        if (result) {
          return resolve(result.public_id);
        }
        return reject(new Error('Cloudinary upload result missing public ID.'));
      }
    );

    bufferToStream(fileBuffer).pipe(uploadStream);
  });
};

export const getSignedDownloadUrl = async (
  publicId: string,
  format: string
) => {
  const signedUrl = await cloudinary.url(publicId, {
    resource_type: 'raw',
    sign_url: true,
    expires_at: Date.now() + 300 * 1000,
    attachment: true,
  });

  return signedUrl;
};
