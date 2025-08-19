"use client"

import { useState, useRef, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Loader2, Send, MessageCircle } from "lucide-react"

type Message = { sender: "user" | "bot"; text: string }

type ChatBotProps = {
  /** optional: call to refresh todos in your dashboard after bot mutates */
  onAfterAction?: () => void
}

export function ChatBot({ onAfterAction }: ChatBotProps) {
  const [open, setOpen] = useState(true)
  const [messages, setMessages] = useState<Message[]>([
    { sender: "bot", text: "Hi! Ask me about your todos. Try: “Show pending tasks”" },
  ])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  const send = async (q?: string) => {
    const query = (q ?? input).trim()
    if (!query || loading) return
    setInput("")
    setMessages((prev) => [...prev, { sender: "user", text: query }])
    setLoading(true)
    try {
      const res = await fetch("http://localhost:4000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // ✅ Backend expects "message" instead of "query"
        body: JSON.stringify({ message: query }),
      })

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`)
      }

      const data = await res.json()
      setMessages((prev) => [
        ...prev,
        { sender: "bot", text: data.answer || data.reply || "…" },
      ])

      if (data.mutated && typeof onAfterAction === "function") {
        onAfterAction()
      }
    } catch (err) {
      console.error("ChatBot error:", err)
      setMessages((prev) => [
        ...prev,
        { sender: "bot", text: "⚠️ Bot failed to respond." },
      ])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    })
  }, [messages, loading])

  return (
    <Card className="w-full md:max-w-lg mt-6">
      <CardHeader className="flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageCircle className="h-5 w-5" />
          <CardTitle>Chatbot Helper</CardTitle>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="hidden sm:inline">
            Ask about todos
          </Badge>
          <Button variant="outline" size="sm" onClick={() => setOpen((o) => !o)}>
            {open ? "Hide" : "Show"}
          </Button>
        </div>
      </CardHeader>

      {open && (
        <CardContent className="space-y-3">
          {/* Chat messages */}
          <div
            ref={scrollRef}
            className="h-64 overflow-y-auto rounded border p-3 whitespace-pre-line text-sm"
          >
            {messages.map((m, i) => (
              <div
                key={i}
                className={m.sender === "user" ? "text-right mb-2" : "text-left mb-2"}
              >
                <span className="font-medium">
                  {m.sender === "user" ? "You" : "Bot"}:
                </span>{" "}
                <span className={m.sender === "user" ? "text-blue-700" : "text-green-700"}>
                  {m.text}
                </span>
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> thinking…
              </div>
            )}
          </div>

          {/* Quick suggestions */}
          <div className="flex flex-wrap gap-2">
            {[
              "Show pending tasks",
              "Show completed tasks",
              "Create task Buy groceries",
              "Mark task 1 as complete",
              "Delete task 2",
              "Show all tasks",
            ].map((t) => (
              <Button key={t} variant="secondary" size="sm" onClick={() => send(t)}>
                {t}
              </Button>
            ))}
          </div>

          {/* Input row */}
          <div className="flex gap-2">
            <Input
              placeholder="Ask about your todos..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
            />
            <Button onClick={() => send()} disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </div>
        </CardContent>
      )}
    </Card>
  )
}
