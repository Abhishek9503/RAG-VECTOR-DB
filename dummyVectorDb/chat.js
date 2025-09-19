import Groq from "groq-sdk";
import dotenv from 'dotenv';
dotenv.config();

import readline from 'node:readline/promises';
import { vectorStore } from "./prepare.js";
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });



export async function chat() {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

    while (true) {
        const userQuestion = await rl.question("You: ");

        if (userQuestion.toLowerCase() === "exit" || userQuestion.toLowerCase() === "quit") {
            console.log("Exiting the chat. Goodbye!");
            break;
        }
        console.log("Question: ", userQuestion);


        //retrival part here
        const relevantChunks = await vectorStore.similaritySearch(userQuestion, 3);
        const context = relevantChunks.map(chunk => chunk.pageContent).join("\n\n");

        const SYSTEM_PROMPT = `You are a helpful assistant. Use the following context to answer the question. If the context does not contain the answer, respond with "I don't know".`;

        const userQuery = `Question: ${userQuestion}
        Context: ${context}
        Answer: `;

        const completion = await groq.chat.completions.create({
            messages: [
                {
                    role: "system",
                    content: SYSTEM_PROMPT,
                },
                {
                    role: "user",
                    content: userQuery,
                },
            ],
            model: "llama-3.3-70b-versatile",
        });



        console.log("Answer:", completion.choices[0].message.content);
    }

    rl.close();
}


chat();