import { PineconeStore } from "@langchain/pinecone";
import { Pinecone } from "@pinecone-database/pinecone";
import { OpenAIEmbeddings } from "@langchain/openai";
import Groq from "groq-sdk";
import { NextResponse } from "next/server";

const pinecone = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY!,
});

export async function POST(req: Request) {
  try {
    const { question, documentId } = await req.json();
    console.log("question:", question);
    if (!question?.trim() || !documentId) {
      return new Response("Missing question or documentId", { status: 400 });
    }

    const embeddings = new OpenAIEmbeddings({
      model: "text-embedding-3-small",
      openAIApiKey: process.env.OPENAI_API_KEY,
    });
    console.log("Embeddings", embeddings);
    const index = pinecone.Index(process.env.PINECONE_INDEX_NAME!);
    const vectorStore = await PineconeStore.fromExistingIndex(embeddings, {
      pineconeIndex: index,
      filter: { documentId },
    });
    console.log("vectorStore", vectorStore);
    const results = await vectorStore.similaritySearch(question, 4);
    console.log("Results", results);
    if (results.length === 0) {
      return NextResponse.json({
        answer: "I don't know the answer to that question",
      });
    }

    const contentText = results.map((r) => r.pageContent).join("\n");
    console.log("contentText: ", contentText);
    const groq = new Groq({
      apiKey: process.env.GROQ_API_KEY,
    });

    const newSummary = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: "You are a helpful AI assistant",
        },
        {
          role: "user",
          content: `Using the following context from a document, please answer the user's question accurately and concisely. If the context doesn't contain relevant information to answer the question, still answer it based on what you know (while referring to the context as much as possible) but let the users know.
            Context:
            ${contentText}
            Question:
            ${question}
            Answer:`,
        },
      ],
      model: "llama-3.3-70b-versatile",
    });

    const summary = newSummary.choices[0]?.message.content;
    return NextResponse.json({
      answer: summary,
    });
  } catch (error) {
    console.error("Error processing question: ", error);
    return NextResponse.json({
      answer: "An error occured while processing your question",
    });
  }
}
