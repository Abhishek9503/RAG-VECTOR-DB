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
            // Get previous chat history for context
            const chatHistory = await this.getChatHistory(sessionId, 10); // Last 10 messages for context

            // Search for relevant context (using same pattern as dummyVectorDb)
            const relevantChunks = await this.embeddingService.searchSimilarChunks(message, 3);

            // Check if we found any relevant document context
            const hasRelevantContext = relevantChunks.length > 0 &&
                relevantChunks.some(chunk => chunk.pageContent && chunk.pageContent.trim().length > 0);

            // Prepare context from relevant chunks
            const documentContext = relevantChunks
                .map(chunk => chunk.pageContent)
                .join('\n\n');

            // Build conversation history for the LLM with improved system prompt
            const conversationMessages = [
                {
                    role: "system",
                    content: `You are a helpful and knowledgeable AI assistant. You can answer questions using multiple sources of information:

${hasRelevantContext ? `Available Document Context:
${documentContext}

` : ''}Instructions:
- If the user's question is related to the uploaded documents and you have relevant document context, use that information primarily
- If no relevant document context is available, or if the question is general knowledge, answer using your training knowledge
- You can have normal conversations about any topic, not just document-related questions
- Always maintain conversation continuity by referencing previous messages when relevant
- Be helpful, conversational, and informative
- If you're specifically asked about document content but no relevant context is found, then mention you don't have relevant information in the uploaded documents

Remember: You are a general-purpose AI assistant who can also access document information when available.`
                }
            ];

            // Add chat history to provide conversation context
            chatHistory.forEach(msg => {
                conversationMessages.push({
                    role: msg.message_type === 'user' ? 'user' : 'assistant',
                    content: msg.content
                });
            });

            // Add current user message
            conversationMessages.push({
                role: 'user',
                content: message
            });

            // Generate response using Groq with full conversation context
            const completion = await this.groq.chat.completions.create({
                messages: conversationMessages,
                model: "llama-3.3-70b-versatile",
                temperature: 0.7,
                max_tokens: 1000
            });

            const response = completion.choices[0].message.content;

            // Save chat messages to database
            await this.saveChatMessage(sessionId, 'user', message, null);
            await this.saveChatMessage(sessionId, 'assistant', response, hasRelevantContext ? documentContext : null);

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
          ORDER BY created_at ASC
          LIMIT $2
        `, [sessionId, limit]);

                return result.rows; // Return in chronological order (oldest first)
            } finally {
                client.release();
            }
        } catch (error) {
            console.error('Error getting chat history:', error);
            return []; // Return empty array if error to prevent breaking chat
        }
    }
}