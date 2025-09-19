import express from 'express';
import { randomUUID } from 'crypto';
import { ChatService } from '../services/chatService.js';

const router = express.Router();
const chatService = new ChatService();

// Start new chat session
router.post('/session', (req, res) => {
    try {
        const sessionId = randomUUID();

        res.json({
            success: true,
            sessionId,
            message: 'New chat session created'
        });
    } catch (error) {
        console.error('Error creating chat session:', error);
        res.status(500).json({ error: 'Failed to create chat session' });
    }
});

// Send message and get response
router.post('/message', async (req, res) => {
    try {
        const { message, sessionId } = req.body;

        if (!message || !sessionId) {
            return res.status(400).json({ error: 'Message and sessionId are required' });
        }

        // Generate response
        const result = await chatService.generateResponse(message, sessionId);

        res.json({
            success: true,
            response: result.response,
            context: result.context,
            sessionId: result.sessionId
        });

    } catch (error) {
        console.error('Error processing chat message:', error);
        res.status(500).json({ error: 'Failed to process message' });
    }
});

// Get chat history
router.get('/history/:sessionId', async (req, res) => {
    try {
        const { sessionId } = req.params;
        const limit = parseInt(req.query.limit) || 20;

        const history = await chatService.getChatHistory(sessionId, limit);

        res.json({
            success: true,
            history,
            sessionId
        });

    } catch (error) {
        console.error('Error fetching chat history:', error);
        res.status(500).json({ error: 'Failed to fetch chat history' });
    }
});

// Stream response (for real-time chat)
router.post('/stream', async (req, res) => {
    try {
        const { message, sessionId } = req.body;

        if (!message || !sessionId) {
            return res.status(400).json({ error: 'Message and sessionId are required' });
        }

        res.writeHead(200, {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Headers': 'Cache-Control'
        });

        // Send initial message
        res.write(`data: ${JSON.stringify({ type: 'start', message: 'Processing your question...' })}\n\n`);

        try {
            // Generate response
            const result = await chatService.generateResponse(message, sessionId);

            // Send response in chunks (simulate streaming)
            const words = result.response.split(' ');
            for (let i = 0; i < words.length; i += 3) {
                const chunk = words.slice(i, i + 3).join(' ');
                res.write(`data: ${JSON.stringify({ type: 'chunk', content: chunk })}\n\n`);
                await new Promise(resolve => setTimeout(resolve, 100)); // Small delay for streaming effect
            }

            // Send completion
            res.write(`data: ${JSON.stringify({
                type: 'complete',
                context: result.context,
                sessionId: result.sessionId
            })}\n\n`);

        } catch (error) {
            res.write(`data: ${JSON.stringify({ type: 'error', error: 'Failed to process message' })}\n\n`);
        }

        res.end();

    } catch (error) {
        console.error('Error in stream endpoint:', error);
        res.status(500).json({ error: 'Failed to process stream' });
    }
});

export default router;