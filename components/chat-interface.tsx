import { ChatMessage, DocumentMetadata } from "@/lib/types";
import { useRef, useState } from "react";
import { Card } from "./ui/card";
import { FileText, Loader2, Send } from "lucide-react";
import { Button } from "./ui/button";
import { ScrollArea } from "./ui/scroll-area";
import { Input } from "./ui/input";

interface ChatInterfaceProps {
  onSendMessage: (message: string, documentId: string) => Promise<string>;
  loading: boolean;
  currentDocument?: DocumentMetadata;
}

export function ChatInterface({
  onSendMessage,
  loading,
  currentDocument,
}: ChatInterfaceProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState<string>("");
  const scrolLRef = useRef<HTMLDivElement>(null);

  const handleSend = async () => {
    if (!input.trim() || loading || !currentDocument) return;
    const userMessage: ChatMessage = {
      // id: crypto.randomUUID(),
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      role: "user",
      content: input,
      timestamp: new Date(),
      documentId: currentDocument.id,
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");

    //get AI response
    const aiResponse = await onSendMessage(input, currentDocument.id);
    const aiMessage: ChatMessage = {
      // id: crypto.randomUUID(),
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      role: "assistant",
      content: aiResponse,
      timestamp: new Date(),
      documentId: currentDocument.id,
    };

    setMessages((prev) => [...prev, aiMessage]);
  };
  return (
    <Card className="h-[500px] flex flex-col">
      {currentDocument ? (
        <div className="p-3 border-b flex items-center justify-between bg-muted/50">
          <div className="flex items-center gap-2">
            <FileText className="size-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              Current Document: {currentDocument.filename}
            </span>
          </div>
          {messages.length > 0 && (
            <Button className="text-muted-foreground hover:text-destructive">
              Clear History
            </Button>
          )}
        </div>
      ) : (
        <div className="p-3 border-b bg-yellow-500/10 text-yellow-900 dark:text-yellow-200 text-sm">
          Please select or upload a document first to start asking questions
        </div>
      )}

      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${
                message.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[80%] rounded-lg p-3 ${
                  message.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                <p className="whitespace-pre-wrap">{message.content}</p>
                <div
                  className={`text-xs mt-1 ${
                    message.role === "user"
                      ? "text-primary-foreground/70"
                      : "text-muted-foreground/70"
                  }`}
                >
                  {new Date(message.timestamp).toLocaleTimeString()}
                </div>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
      <div className="p-4 border-t">
        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
            placeholder={
              currentDocument
                ? "Type a message..."
                : "Please select or upload a document to start asking questions..."
            }
            disabled={loading || !currentDocument}
          />
          <Button onClick={handleSend} disabled={loading || !currentDocument}>
            {loading ? <Loader2 className="animate-spin" /> : <Send />}
          </Button>
        </div>
      </div>
    </Card>
  );
}
