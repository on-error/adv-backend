import { Router } from 'express';
import authMiddleware from '../../middleware/authMiddleware';
import { prisma } from '../../lib/prisma';
import z from 'zod';
import upload from '../../utils/multer';
import {
  getSignedDownloadUrl,
  uploadPrivateFile,
} from '../../services/cloudinary';

const router = Router();

router.post(
  '/upload',
  authMiddleware,
  upload.single('file'),
  async (req, res) => {
    const { workspaceId } = req.body;
    const { userId, file } = req;

    const error = z.object({
      workspaceId: z.string().min(1),
    });

    try {
      if (!file) {
        return res.status(400).json({ error: 'File is required' });
      }

      const publicId = await uploadPrivateFile(file.buffer);

      const signedUrl = await getSignedDownloadUrl(
        publicId as string,
        file.mimetype as string
      );

      const fileData = await prisma.file.create({
        data: {
          name: file.originalname,
          uploadedBy: userId,
          workspaceId: workspaceId,
          url: publicId as string,
          type: file.mimetype,
          size: file.size,
        },
      });

      return res.status(200).json({
        message: 'File uploaded successfully',
        file: fileData,
        signedUrl,
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
);

router.get('/:fileId', authMiddleware, async (req, res) => {
  const { fileId } = req.params;

  try {
    const file = await prisma.file.findUnique({
      where: { id: fileId },
      select: {
        url: true,
        type: true,
      },
    });

    if (!file) {
      return res.status(400).json({ error: 'File not found' });
    }

    const signedUrl = await getSignedDownloadUrl(file.url, file.type);

    return res
      .status(200)
      .json({ message: 'File fetched successfully', url: signedUrl });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:fileId', authMiddleware, async (req, res) => {
  const { fileId } = req.params;

  try {
    const file = await prisma.file.findUnique({
      where: { id: fileId },
      select: { id: true },
    });

    if (!file) {
      return res.status(400).json({ error: 'File not found' });
    }

    await prisma.file.update({
      where: { id: fileId },
      data: { status: 'INACTIVE' },
    });

    return res.status(200).json({ message: 'File deleted successfully' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
