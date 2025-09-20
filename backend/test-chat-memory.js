// Test chat functionality - both document context and general knowledge
// This script tests if the chat service can handle both types of questions

import { ChatService } from './src/services/chatService.js';

async function testChatFunctionality() {
    const chatService = new ChatService();
    const testSessionId = 'test-general-session';

    console.log('🧪 Testing Chat Functionality...\n');

    try {
        // Test general knowledge question
        console.log('👤 User: What is the capital of France?');
        const response1 = await chatService.generateResponse('What is the capital of France?', testSessionId);
        console.log('🤖 Assistant:', response1.response);
        console.log('');

        // Test document-related question
        console.log('👤 User: What technologies are mentioned in the uploaded document?');
        const response2 = await chatService.generateResponse('What technologies are mentioned in the uploaded document?', testSessionId);
        console.log('🤖 Assistant:', response2.response);
        console.log('');

        // Test casual conversation
        console.log('👤 User: How are you doing today?');
        const response3 = await chatService.generateResponse('How are you doing today?', testSessionId);
        console.log('🤖 Assistant:', response3.response);
        console.log('');

        // Test math question
        console.log('👤 User: What is 15 * 7?');
        const response4 = await chatService.generateResponse('What is 15 * 7?', testSessionId);
        console.log('🤖 Assistant:', response4.response);

        console.log('\n✅ Chat functionality test completed!');
        console.log('The bot should now answer both document-related AND general questions.');

    } catch (error) {
        console.error('❌ Test failed:', error);
    }
}

// Run the test
testChatFunctionality();