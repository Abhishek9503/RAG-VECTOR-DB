import { indexTheDocument } from "./prepare.js";

console.log("Hello, World!");



/**
 * Implementation plan 
 * Stage1: Indexing
 * 1. Load the doucment - pdf , text
 * 2. Chunk the document 
 * 3. Create vector  embeddings for each chunk
 * 4. Store the embeddings in a vector database
 * 
 * 
 * Stage2: Using the Chatbot
 * 1. Setup LLM
 * 2. Setup the retriever to get relevant chunks from vector database
 * 3. Setup the chain to combine LLM and retriever
 * 4. Setup the user interface to interact with the chatbot
 * 5. Test the chatbot Congratulations! You have successfully implemented a document-based chatbot using LangChain and OpenAI.
 * 
 * **/


const filePath = './cg-internal-docs.pdf'

indexTheDocument(filePath);