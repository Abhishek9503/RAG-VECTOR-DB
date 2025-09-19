import { GoogleGenerativeAIEmbeddings } from '@langchain/google-genai';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { pool } from '../database.js';
import fs from 'fs';
import { getPdfParse } from '../utils/pdfWrapper.js';

export class EmbeddingService {
    constructor() {
        try {
            this.embeddings = new GoogleGenerativeAIEmbeddings({
                model: 'text-embedding-004',
                apiKey: process.env.GOOGLE_API_KEY,
            });

            this.textSplitter = new RecursiveCharacterTextSplitter({
                chunkSize: 500,
                chunkOverlap: 100,
            });
        } catch (error) {
            console.error('Error initializing EmbeddingService:', error);
            throw error;
        }
    }

    async generateEmbedding(text) {
        try {
            const embedding = await this.embeddings.embedQuery(text);
            return embedding;
        } catch (error) {
            console.error('Error generating embedding:', error);
            throw error;
        }
    }

    async checkIfDocumentProcessed(documentId) {
        try {
            const client = await pool.connect();
            const result = await client.query(
                'SELECT processed, total_chunks FROM documents WHERE id = $1',
                [documentId]
            );
            client.release();

            if (result.rows.length === 0) return false;
            return result.rows[0].processed && result.rows[0].total_chunks > 0;
        } catch (error) {
            console.error('Error checking document status:', error);
            return false;
        }
    }

    async processDocument(documentId, filePath) {
        try {
            console.log(`📄 Processing document ID: ${documentId}`);

            // Check if file exists
            if (!fs.existsSync(filePath)) {
                throw new Error(`File not found: ${filePath}`);
            }

            // Check if already processed
            const alreadyProcessed = await this.checkIfDocumentProcessed(documentId);
            if (alreadyProcessed) {
                console.log(`✅ Document ${documentId} already processed. Skipping to save tokens.`);
                return { success: true, message: 'Already processed' };
            }

            // Get safe pdf-parse instance to avoid debug mode execution
            const pdfParse = await getPdfParse();

            // Read and parse PDF with error handling
            let dataBuffer;
            try {
                dataBuffer = fs.readFileSync(filePath);
            } catch (error) {
                throw new Error(`Failed to read file ${filePath}: ${error.message}`);
            }

            const data = await pdfParse(dataBuffer);
            const content = data.text;

            if (!content || content.trim().length === 0) {
                throw new Error('No text content found in PDF');
            }

            // Split into chunks
            const chunks = await this.textSplitter.splitText(content);
            console.log(`📝 Created ${chunks.length} chunks`);

            // Process chunks and store embeddings
            const client = await pool.connect();

            try {
                await client.query('BEGIN');

                for (let i = 0; i < chunks.length; i++) {
                    const chunk = chunks[i];
                    console.log(`🔄 Processing chunk ${i + 1}/${chunks.length}`);

                    // Generate embedding
                    const embedding = await this.generateEmbedding(chunk);

                    // Store chunk with embedding
                    await client.query(`
            INSERT INTO document_chunks (document_id, chunk_index, content, embedding, metadata)
            VALUES ($1, $2, $3, $4, $5)
          `, [
                        documentId,
                        i,
                        chunk,
                        JSON.stringify(embedding),
                        JSON.stringify({
                            chunk_size: chunk.length,
                            processed_at: new Date().toISOString(),
                            source: filePath
                        })
                    ]);
                }

                // Update document as processed
                await client.query(`
          UPDATE documents 
          SET processed = TRUE, total_chunks = $1 
          WHERE id = $2
        `, [chunks.length, documentId]);

                await client.query('COMMIT');
                console.log(`✅ Successfully processed document ${documentId} with ${chunks.length} chunks`);

                return { success: true, chunks: chunks.length };
            } catch (error) {
                await client.query('ROLLBACK');
                throw error;
            } finally {
                client.release();
            }
        } catch (error) {
            console.error('Error processing document:', error);
            throw error;
        }
    }

    async searchSimilarChunks(query, limit = 3) {
        try {
            // Generate embedding for query
            const queryEmbedding = await this.generateEmbedding(query);

            const client = await pool.connect();

            try {
                // Search for similar chunks using cosine similarity
                const result = await client.query(`
          SELECT 
            dc.content,
            dc.metadata,
            d.filename,
            d.original_name,
            1 - (dc.embedding <=> $1::vector) as similarity
          FROM document_chunks dc
          JOIN documents d ON dc.document_id = d.id
          WHERE d.processed = TRUE
          ORDER BY dc.embedding <=> $1::vector
          LIMIT $2
        `, [JSON.stringify(queryEmbedding), limit]);

                return result.rows.map(row => ({
                    pageContent: row.content,
                    metadata: {
                        ...row.metadata,
                        filename: row.filename,
                        originalName: row.original_name,
                        similarity: row.similarity && !isNaN(row.similarity) ? row.similarity : 0
                    }
                }));
            } finally {
                client.release();
            }
        } catch (error) {
            console.error('Error searching similar chunks:', error);
            throw error;
        }
    }
}