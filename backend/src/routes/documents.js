import express from 'express';
import multer from 'multer';
import path from 'path';
import { pool } from '../database.js';
import { EmbeddingService } from '../services/embeddingService.js';

const router = express.Router();
const embeddingService = new EmbeddingService();

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024, // 10MB default
    },
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf') {
            cb(null, true);
        } else {
            cb(new Error('Only PDF files are allowed!'), false);
        }
    }
});

// Upload document endpoint
router.post('/upload', upload.single('document'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const client = await pool.connect();

        try {
            // Save document metadata
            const result = await client.query(`
        INSERT INTO documents (filename, original_name, file_path, file_size, mime_type)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id
      `, [
                req.file.filename,
                req.file.originalname,
                req.file.path,
                req.file.size,
                req.file.mimetype
            ]);

            const documentId = result.rows[0].id;

            // Process document asynchronously
            setImmediate(async () => {
                try {
                    await embeddingService.processDocument(documentId, req.file.path);
                    console.log(`✅ Document ${documentId} processed successfully`);
                } catch (error) {
                    console.error(`❌ Error processing document ${documentId}:`, error);
                    // Don't fail the upload if embedding processing fails
                }
            });

            res.json({
                success: true,
                documentId,
                filename: req.file.originalname,
                message: 'Document uploaded successfully. Processing in background...'
            });

        } finally {
            client.release();
        }

    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ error: 'Failed to upload document' });
    }
});

// Get all documents
router.get('/', async (req, res) => {
    try {
        const client = await pool.connect();

        try {
            const result = await client.query(`
        SELECT id, original_name, file_size, uploaded_at, processed, total_chunks
        FROM documents
        ORDER BY uploaded_at DESC
      `);

            res.json({
                success: true,
                documents: result.rows
            });

        } finally {
            client.release();
        }

    } catch (error) {
        console.error('Error fetching documents:', error);
        res.status(500).json({ error: 'Failed to fetch documents' });
    }
});

// Get document status
router.get('/:id/status', async (req, res) => {
    try {
        const documentId = req.params.id;
        const client = await pool.connect();

        try {
            const result = await client.query(`
        SELECT id, original_name, processed, total_chunks, uploaded_at
        FROM documents
        WHERE id = $1
      `, [documentId]);

            if (result.rows.length === 0) {
                return res.status(404).json({ error: 'Document not found' });
            }

            res.json({
                success: true,
                document: result.rows[0]
            });

        } finally {
            client.release();
        }

    } catch (error) {
        console.error('Error fetching document status:', error);
        res.status(500).json({ error: 'Failed to fetch document status' });
    }
});

// Delete document
router.delete('/:id', async (req, res) => {
    try {
        const documentId = req.params.id;
        const client = await pool.connect();

        try {
            await client.query('BEGIN');

            // Delete chunks first (due to foreign key constraint)
            await client.query('DELETE FROM document_chunks WHERE document_id = $1', [documentId]);

            // Delete document
            const result = await client.query('DELETE FROM documents WHERE id = $1 RETURNING *', [documentId]);

            if (result.rows.length === 0) {
                await client.query('ROLLBACK');
                return res.status(404).json({ error: 'Document not found' });
            }

            await client.query('COMMIT');

            res.json({
                success: true,
                message: 'Document deleted successfully'
            });

        } finally {
            client.release();
        }

    } catch (error) {
        console.error('Error deleting document:', error);
        res.status(500).json({ error: 'Failed to delete document' });
    }
});

export default router;