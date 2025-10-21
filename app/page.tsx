/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";
import { Card } from "@/components/ui/card";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Loader2 } from "lucide-react";
import { ChatInterface } from "@/components/chat-interface";
import { DocumentMetadata } from "@/lib/types";

export default function Home() {
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(false);
  const [error, setError] = useState<string>("");
  const [summary, setSummary] = useState<string>("");
  const [currentDocument, setCurrentDocument] = useState<DocumentMetadata>();
  const [documents, setDocuments] = useState<DocumentMetadata[]>([]);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    try {
      setError("");
      setUploadProgress(true);
      const formData = new FormData();
      formData.append("file", acceptedFiles[0]);

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) {
        throw new Error("Failed to upload document");
      }
      const data = await response.json();
      setSummary(data.summary);

      const newDoc: DocumentMetadata = {
        id: data.documentId,
        filename: acceptedFiles[0].name,
        uploadedAt: new Date(),
        summary: data.summary,
        pageCount: data.pageCount,
        fileSize: acceptedFiles[0].size,
      };

      setDocuments((prev) => [...prev, newDoc]);
      setCurrentDocument(newDoc);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "An unknown error occured"
      );
    } finally {
      setUploadProgress(false);
    }
  }, []);
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"] },
    maxSize: 10 * 1024 * 1024,
  });

  const handleMessage = async (message: string, documentId: string) => {
    try {
      setLoading(true);
      const response = await fetch("/api/question", {
        method: "POST",
        body: JSON.stringify({
          question: message,
          documentId,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to send question");
      }
      const data = await response.json();
      return data.answer;
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "An unknown error occurred"
      );
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold">AI DOCUMENT ASSISTANT</h1>
        </div>
        <div className="w-full">
          <Card className="p-6 mb-8">
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                isDragActive
                  ? "border-blue-500"
                  : "border-gray-300 dark:border-gray-700"
              }`}
            >
              <input {...getInputProps()} />
              {uploadProgress ? (
                <div className="flex items-center gap-2 justify-center">
                  <Loader2 className="animate-spin size-4" />
                  <p>Processing document...</p>
                </div>
              ) : (
                <p>Drag and drop PDF files here, or click to select files</p>
              )}
            </div>
          </Card>

          {error && (
            <div className="bg-red-50 text-red-500 p-4 rounded-lg mb-4">
              {error}
            </div>
          )}
          {summary && (
            <Card className="p-6 mb-8">
              <h2 className="text-xl font-semibold mb-4">Document Summary</h2>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                {summary}
              </p>
            </Card>
          )}

          <ChatInterface
            onSendMessage={handleMessage}
            loading={loading}
            currentDocument={currentDocument}
          />
        </div>
      </div>
    </div>
  );
}
