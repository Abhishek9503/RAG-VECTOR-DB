import { PDFLoader } from '@langchain/community/document_loaders/fs/pdf';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { GoogleGenerativeAIEmbeddings } from '@langchain/google-genai';
import { PineconeStore } from '@langchain/pinecone';
import { Pinecone as PineconeClient } from '@pinecone-database/pinecone';

import dotenv from 'dotenv';
dotenv.config();

const embeddings = new GoogleGenerativeAIEmbeddings({
    model: 'text-embedding-004',
    apiKey: process.env.GOOGLE_API_KEY,
});

// Comment out the test embedding to save tokens
// const emdOutput = await embeddings.embedQuery("Hello, World!");
// console.log("This is the embedding output ", emdOutput);

const pinecone = new PineconeClient();
const pineconeIndex = pinecone.Index(process.env.PINECONE_INDEX_NAME);

export const vectorStore = await PineconeStore.fromExistingIndex(embeddings, {
    pineconeIndex,
    maxConcurrency: 5,
});

// Check if documents already exist to avoid re-indexing
export async function checkIfDocumentsExist(fileName) {
    try {
        // Get index stats to see if any vectors exist
        const stats = await pineconeIndex.describeIndexStats();

        // If no vectors in index, documents don't exist
        if (stats.totalVectorCount === 0) {
            return false;
        }

        // Try to query by metadata filter instead of content search
        // This avoids using embedding tokens
        const results = await pineconeIndex.query({
            vector: new Array(768).fill(0), // Dummy vector (won't affect results due to filter)
            topK: 1,
            filter: {
                source: { $eq: `./${fileName}` }
            }
        });

        return results.matches && results.matches.length > 0;

    } catch (error) {
        console.log("Could not check existing documents, proceeding with indexing");
        return false;
    }
}

export async function indexTheDocument(filePath) {
    const fileName = filePath.split('/').pop() || filePath.split('\\').pop();

    // Check if documents already exist
    const documentsExist = await checkIfDocumentsExist(fileName);

    if (documentsExist) {
        console.log(`✅ Documents from ${fileName} already exist in vector store. Skipping indexing to save tokens.`);
        return;
    }

    console.log(`📄 Loading and indexing new document: ${fileName}`);

    const loader = new PDFLoader(filePath, { splitPages: false });
    const doc = await loader.load();

    const textSplitter = new RecursiveCharacterTextSplitter({
        chunkSize: 500,
        chunkOverlap: 100,
    });

    const texts = await textSplitter.splitText(doc[0].pageContent);

    const documents = texts.map((chunk) => {
        return {
            pageContent: chunk,
            metadata: {
                ...doc[0].metadata,
                indexed_at: new Date().toISOString(),
                chunk_index: texts.indexOf(chunk)
            },
        };
    });

    console.log(`🔄 Adding ${documents.length} document chunks to vector store...`);
    await vectorStore.addDocuments(documents);
    console.log(`✅ Successfully indexed ${documents.length} chunks from ${fileName}`);
}
