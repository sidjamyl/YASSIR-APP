---
name: chat-centric-ui
description: Build production-grade chat-centric interfaces using Next.js 15, React 18, Tailwind CSS v4, and shadcn/ui. Use when the user asks to build chat UIs, conversational interfaces, messaging components, AI chat interfaces, chatbot UIs, message bubbles, chat input areas, conversation threads, streaming response displays, or any interface where the primary interaction is message-based. Triggers on requests like "build a chat", "create a messaging UI", "add a chat panel", "AI assistant interface", "conversational UI", "chat widget", "streaming chat", or "message thread".
---

# Chat-Centric UI

Build polished, accessible chat interfaces with Next.js 15 App Router, shadcn/ui, Tailwind CSS v4, and TypeScript.

## Stack Assumptions

- **Next.js 15** with App Router (`app/` directory)
- **React 18** with Server Components + Client Components
- **Tailwind CSS v4** with `@theme` design tokens
- **shadcn/ui** components (Radix UI primitives + CVA)
- **Lucide React** for icons
- **Zod** for message validation
- **TypeScript** strict mode

## Decision Tree

1. **What type of chat?**
   - AI assistant chat (streaming responses, markdown) -> See [streaming.md](references/streaming.md)
   - Human-to-human messaging (WebSocket, presence) -> See [components.md](references/components.md)
   - Embedded chat widget (floating panel) -> See [layouts.md](references/layouts.md)

2. **Layout needed?**
   - Full-page chat -> See [layouts.md](references/layouts.md) "Full-Page Chat Layout"
   - Sidebar + chat -> See [layouts.md](references/layouts.md) "Sidebar Chat Layout"
   - Floating widget -> See [layouts.md](references/layouts.md) "Floating Chat Widget"
   - Split panel -> See [layouts.md](references/layouts.md) "Split Panel Layout"

3. **Message complexity?**
   - Text only -> Basic `ChatMessage` component
   - Rich content (code, images, cards) -> See [components.md](references/components.md) "Rich Message Types"
   - AI streaming -> See [streaming.md](references/streaming.md)

## Core Architecture

### File Organization

```
app/
  chat/
    layout.tsx          # Chat layout with sidebar
    page.tsx            # Main chat view
    [conversationId]/
      page.tsx          # Specific conversation
components/
  chat/
    chat-container.tsx  # Main chat wrapper
    chat-header.tsx     # Conversation header
    chat-input.tsx      # Message input area
    chat-message.tsx    # Individual message bubble
    chat-message-list.tsx # Scrollable message list
    chat-sidebar.tsx    # Conversation list sidebar
    chat-typing.tsx     # Typing indicator
    chat-empty.tsx      # Empty state
```

### Core Types

```typescript
type MessageRole = "user" | "assistant" | "system";
type MessageStatus = "sending" | "sent" | "delivered" | "read" | "error";

interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: Date;
  status?: MessageStatus;
  attachments?: Attachment[];
  metadata?: Record<string, unknown>;
}

interface Conversation {
  id: string;
  title: string;
  lastMessage?: ChatMessage;
  unreadCount: number;
  updatedAt: Date;
  participants?: Participant[];
}

interface Attachment {
  id: string;
  type: "image" | "file" | "code";
  url: string;
  name: string;
  size?: number;
}
```

### Essential Chat Input Component

```tsx
"use client";

import { useState, useRef, useCallback, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SendHorizontal, Paperclip } from "lucide-react";

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

export function ChatInput({ onSend, disabled, placeholder = "Type a message..." }: ChatInputProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSend = useCallback(() => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue("");
    textareaRef.current?.focus();
  }, [value, disabled, onSend]);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="border-t bg-background p-4">
      <div className="mx-auto flex max-w-3xl items-end gap-2">
        <Button variant="ghost" size="icon" className="shrink-0" aria-label="Attach file">
          <Paperclip className="size-5" />
        </Button>
        <Textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          rows={1}
          className="min-h-10 max-h-40 resize-none"
        />
        <Button
          onClick={handleSend}
          disabled={!value.trim() || disabled}
          size="icon"
          className="shrink-0"
          aria-label="Send message"
        >
          <SendHorizontal className="size-5" />
        </Button>
      </div>
    </div>
  );
}
```

### Essential Message Bubble

```tsx
"use client";

import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { ChatMessage } from "@/lib/types";

interface ChatMessageBubbleProps {
  message: ChatMessage;
  isGrouped?: boolean;
}

export function ChatMessageBubble({ message, isGrouped }: ChatMessageBubbleProps) {
  const isUser = message.role === "user";

  return (
    <div className={cn("flex gap-3 px-4", isUser ? "flex-row-reverse" : "flex-row")}>
      {!isGrouped && (
        <Avatar className="size-8 shrink-0">
          <AvatarFallback className={cn(isUser ? "bg-primary text-primary-foreground" : "bg-muted")}>
            {isUser ? "U" : "A"}
          </AvatarFallback>
        </Avatar>
      )}
      {isGrouped && <div className="w-8 shrink-0" />}
      <div
        className={cn(
          "max-w-[75%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
          isUser
            ? "bg-primary text-primary-foreground rounded-br-md"
            : "bg-muted text-foreground rounded-bl-md"
        )}
      >
        {message.content}
      </div>
    </div>
  );
}
```

## Key Patterns

### Auto-scroll to Bottom

```tsx
const scrollRef = useRef<HTMLDivElement>(null);
const [isAtBottom, setIsAtBottom] = useState(true);

const scrollToBottom = useCallback(() => {
  scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
}, []);

// Auto-scroll on new messages only if already at bottom
useEffect(() => {
  if (isAtBottom) scrollToBottom();
}, [messages, isAtBottom, scrollToBottom]);

// Track scroll position
const handleScroll = useCallback(() => {
  if (!scrollRef.current) return;
  const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
  setIsAtBottom(scrollHeight - scrollTop - clientHeight < 40);
}, []);
```

### Message Grouping

Group consecutive messages from the same sender to avoid repetitive avatars:

```tsx
function groupMessages(messages: ChatMessage[]) {
  return messages.map((msg, i) => ({
    ...msg,
    isGroupStart: i === 0 || messages[i - 1].role !== msg.role,
    isGroupEnd: i === messages.length - 1 || messages[i + 1].role !== msg.role,
  }));
}
```

### Optimistic Updates

```tsx
const sendMessage = useCallback(async (content: string) => {
  const optimistic: ChatMessage = {
    id: crypto.randomUUID(),
    role: "user",
    content,
    createdAt: new Date(),
    status: "sending",
  };
  setMessages((prev) => [...prev, optimistic]);

  try {
    const saved = await fetch("/api/chat", {
      method: "POST",
      body: JSON.stringify({ content }),
    }).then((r) => r.json());
    setMessages((prev) => prev.map((m) => (m.id === optimistic.id ? { ...m, ...saved, status: "sent" } : m)));
  } catch {
    setMessages((prev) => prev.map((m) => (m.id === optimistic.id ? { ...m, status: "error" } : m)));
  }
}, []);
```

## Design Guidelines

- **Max width**: Constrain message area to `max-w-3xl` centered for readability
- **Bubble width**: Cap at `max-w-[75%]` to prevent wall-of-text messages
- **Spacing**: Use `gap-1` for grouped messages, `gap-4` between different senders
- **Rounded corners**: Use `rounded-2xl` with reduced radius on the sender side (`rounded-br-md` for user, `rounded-bl-md` for assistant)
- **Colors**: User = `bg-primary text-primary-foreground`, Assistant = `bg-muted text-foreground`
- **Input area**: Sticky at bottom with `border-t`, auto-resize textarea
- **Empty state**: Show centered illustration + prompt suggestions
- **Timestamps**: Show on hover or between message groups separated by >5 minutes
- **Typing indicator**: Three animated dots in a muted bubble

## Accessibility

- `aria-label` on send/attach buttons
- `role="log"` and `aria-live="polite"` on message list
- `aria-label` on message bubbles with sender + time
- Keyboard: Enter to send, Shift+Enter for newline, Escape to clear
- Focus management: auto-focus input after sending
- Reduced motion: respect `prefers-reduced-motion`

## Detailed References

- **Full component catalog with code**: See [references/components.md](references/components.md)
- **Layout patterns (full-page, sidebar, widget, split)**: See [references/layouts.md](references/layouts.md)
- **AI streaming, SSE, and real-time patterns**: See [references/streaming.md](references/streaming.md)
