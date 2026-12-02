import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import SendIcon from "@mui/icons-material/Send";
import StopCircleIcon from "@mui/icons-material/StopCircle";
import { useChatStore } from "../store/useChatStore";
import { MessageBubble } from "./MessageBubble";

const QUICK_PROMPTS = [
  "Show a chart",
  "Show a table",
  "Show a code example",
  "Show an image",
  "Show choices",
];

export const ChatArea: React.FC = () => {
  const {
    messages,
    isStreaming,
    error,
    sendMessage,
    stopStreaming,
    regenerateLast,
    setFeedback,
  } = useChatStore();
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isStreaming) return;
    const text = input;
    setInput("");
    await sendMessage(text);
  };

  const lastAssistantId = [...messages]
    .reverse()
    .find((m) => m.role === "assistant")?.id;

  return (
    <Box sx={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
      <Box sx={{ flex: 1, overflowY: "auto", p: 3, maxWidth: 920, width: "100%", mx: "auto" }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {messages.length === 0 ? (
          <Box sx={{ textAlign: "center", mt: 10 }}>
            <Typography variant="h4" fontWeight={700} gutterBottom>
              How can I help you today?
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
              Try any quick prompt below to test streaming, charts, tables, code, and images.
            </Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 1 }}>
              {QUICK_PROMPTS.map((p) => (
                <Chip
                  key={p}
                  label={p}
                  clickable
                  color="primary"
                  variant="outlined"
                  onClick={() => sendMessage(p)}
                />
              ))}
            </Box>
          </Box>
        ) : (
          messages.map((msg) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              isLastAssistant={msg.id === lastAssistantId}
              isStreaming={isStreaming && msg.id === lastAssistantId}
              onSelectChoice={(choice) => sendMessage(choice)}
              onRegenerate={regenerateLast}
              onFeedback={setFeedback}
            />
          ))
        )}
        <div ref={bottomRef} />
      </Box>

      <Box sx={{ p: 2, borderTop: 1, borderColor: "divider", bgcolor: "background.paper" }}>
        <Paper
          component="form"
          onSubmit={handleSend}
          variant="outlined"
          sx={{
            maxWidth: 920,
            mx: "auto",
            p: 1,
            display: "flex",
            alignItems: "center",
            gap: 1,
          }}
        >
          <TextField
            fullWidth
            multiline
            maxRows={4}
            placeholder="Message ChatGPT Clone... (try: chart, table, code, image, choices)"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            variant="standard"
            InputProps={{ disableUnderline: true }}
            sx={{ px: 1 }}
          />

          {isStreaming ? (
            <Button
              variant="contained"
              color="error"
              startIcon={<StopCircleIcon />}
              onClick={stopStreaming}
            >
              Stop generating
            </Button>
          ) : (
            <IconButton type="submit" color="primary" disabled={!input.trim()}>
              <SendIcon />
            </IconButton>
          )}
        </Paper>
      </Box>
    </Box>
  );
};
