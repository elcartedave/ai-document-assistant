import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { OpenAIEmbeddings } from "@langchain/openai";
import { PineconeStore } from "@langchain/pinecone";
import { Pinecone } from "@pinecone-database/pinecone";
import { RecursiveCharacterTextSplitter } from "langchain/text_splitter";
import { NextResponse } from "next/server";
import Groq from "groq-sdk";

const pinecone = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY!,
});

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;
    if (!file) {
      return new Response("No file provided", { status: 400 });
    }

    //generate document id
    const documentId = crypto.randomUUID();

    //convert file to blob
    const blob = new Blob([await file.arrayBuffer()], { type: file.type });

    //Load and parse pdf
    const loader = new PDFLoader(blob);
    const docs = await loader.load();
    console.log(docs);

    //Split text into chunks
    const textSplitter = new RecursiveCharacterTextSplitter({
      chunkSize: 1000,
      chunkOverlap: 200,
    });

    const splitDocs = await textSplitter.splitDocuments(docs);

    //Add documentId to metadata of each chunk
    const docsWithMetadata = splitDocs.map((doc) => ({
      ...doc,
      metadata: {
        ...doc.metadata,
        documentId,
      },
    }));

    console.log("splitDocs", splitDocs);
    console.log("withMetadata", docsWithMetadata);

    // Generate summary
    // const openai = new OpenAI({
    //   openAIApiKey: process.env.OPENAI_API_KEY!,
    // });

    // const summary = await openai.invoke(
    //   `Summarize the following document: ${splitDocs[0].pageContent}`
    // );

    // console.log("SUMMARY:", summary);

    const groq = new Groq({
      apiKey: process.env.GROQ_API_KEY,
    });

    const newSummary = await groq.chat.completions.create({
      messages: [
        { role: "system", content: "You are a helpful assistant." },
        {
          role: "user",
          content: `Summarize the following document: ${splitDocs[0].pageContent}`,
        },
      ],
      model: "llama-3.3-70b-versatile",
    });

    const summary = newSummary.choices[0]?.message.content;

    console.log("parsed: ", splitDocs[0].pageContent);
    //Store in Pinecone with metadata
    const embeddings = new OpenAIEmbeddings({
      openAIApiKey: process.env.OPENAI_API_KEY!,
      model: "text-embedding-3-small",
    });

    const index = pinecone.Index(process.env.PINECONE_INDEX_NAME!);

    await PineconeStore.fromDocuments(docsWithMetadata, embeddings, {
      pineconeIndex: index,
    });

    return NextResponse.json({
      summary,
      documentId,
      pageCount: docs.length,
    });
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown Error";
    console.error(errorMessage);
    return new Response(errorMessage, { status: 500 });
  }
}
