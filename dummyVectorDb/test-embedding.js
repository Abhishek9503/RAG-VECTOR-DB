import { GoogleGenerativeAIEmbeddings } from '@langchain/google-genai';
import dotenv from 'dotenv';
dotenv.config();

async function testEmbedding() {
    const embeddings = new GoogleGenerativeAIEmbeddings({
        model: 'text-embedding-004',
        apiKey: process.env.GOOGLE_API_KEY,
    });

    try {
        const testEmbedding = await embeddings.embedQuery('test');
        console.log('✅ Gemini text-embedding-004 dimensions:', testEmbedding.length);
        console.log('📊 Sample embedding (first 5 values):', testEmbedding.slice(0, 5));

        // Determine the metric
        console.log('\n📋 Pinecone Index Configuration for Gemini:');
        console.log('Model: text-embedding-004');
        console.log('Dimensions:', testEmbedding.length);
        console.log('Metric: cosine (recommended for text embeddings)');
        console.log('Cloud: AWS');
        console.log('Region: us-east-1 (or your preferred region)');
        console.log('Capacity Mode: Serverless (recommended for development)');

    } catch (error) {
        console.error('❌ Error testing embedding:', error.message);
        console.log('\n⚠️  Make sure you have added your GOOGLE_API_KEY to the .env file');
        console.log('Get your API key from: https://aistudio.google.com/app/apikey');
    }
}

testEmbedding();