import Groq from 'groq-sdk';
import { EmbeddingService } from './embeddingService.js';
import { pool } from '../database.js';

export class ChatService {
    constructor() {
        this.groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
        this.embeddingService = new EmbeddingService();
    }

    async generateResponse(message, sessionId) {
        try {
            // Search for relevant context (using same pattern as dummyVectorDb)
            const relevantChunks = await this.embeddingService.searchSimilarChunks(message, 3);

            // Prepare context from relevant chunks (matching dummyVectorDb format)
            const context = relevantChunks
                .map(chunk => chunk.pageContent)
                .join('\n\n');

            // System prompt matching dummyVectorDb pattern
            const systemPrompt = `You are a helpful assistant. Use the following context to answer the question. If the context does not contain the answer, respond with "I don't know".`;

            const userQuery = `Question: ${message}
Context: ${context}
Answer: `;

            // Generate response using Groq (same model as dummyVectorDb)
            const completion = await this.groq.chat.completions.create({
                messages: [
                    {
                        role: "system",
                        content: systemPrompt
                    },
                    {
                        role: "user",
                        content: userQuery
                    }
                ],
                model: "llama-3.3-70b-versatile"
            });

            const response = completion.choices[0].message.content;

            // Save chat messages to database
            await this.saveChatMessage(sessionId, 'user', message, null);
            await this.saveChatMessage(sessionId, 'assistant', response, context);

            return {
                response,
                context: relevantChunks,
                sessionId
            };
        } catch (error) {
            console.error('Error generating response:', error);
            throw error;
        }
    }

    async saveChatMessage(sessionId, messageType, content, contextUsed) {
        try {
            const client = await pool.connect();

            try {
                // Ensure session exists
                await client.query(`
          INSERT INTO chat_sessions (session_id, last_activity)
          VALUES ($1, CURRENT_TIMESTAMP)
          ON CONFLICT (session_id) 
          DO UPDATE SET last_activity = CURRENT_TIMESTAMP
        `, [sessionId]);

                // Save message
                await client.query(`
          INSERT INTO chat_messages (session_id, message_type, content, context_used)
          VALUES ($1, $2, $3, $4)
        `, [sessionId, messageType, content, contextUsed]);

            } finally {
                client.release();
            }
        } catch (error) {
            console.error('Error saving chat message:', error);
            throw error;
        }
    }

    async getChatHistory(sessionId, limit = 20) {
        try {
            const client = await pool.connect();

            try {
                const result = await client.query(`
          SELECT message_type, content, created_at
          FROM chat_messages
          WHERE session_id = $1
          ORDER BY created_at DESC
          LIMIT $2
        `, [sessionId, limit]);

                return result.rows.reverse(); // Return in chronological order
            } finally {
                client.release();
            }
        } catch (error) {
            console.error('Error getting chat history:', error);
            throw error;
        }
    }
}