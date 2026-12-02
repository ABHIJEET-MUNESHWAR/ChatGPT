import React, { useState } from "react";
import {
  Box,
  Chip,
  IconButton,
  Paper,
  Snackbar,
  Tooltip,
  Typography,
  useTheme,
} from "@mui/material";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import CheckIcon from "@mui/icons-material/Check";
import RefreshIcon from "@mui/icons-material/Refresh";
import ThumbUpOutlinedIcon from "@mui/icons-material/ThumbUpOutlined";
import ThumbUpIcon from "@mui/icons-material/ThumbUp";
import ThumbDownOutlinedIcon from "@mui/icons-material/ThumbDownOutlined";
import ThumbDownIcon from "@mui/icons-material/ThumbDown";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark, oneLight } from "react-syntax-highlighter/dist/esm/styles/prism";
import { Message } from "../api/client";
import { ChartPayload, ChartRenderer } from "./ChartRenderer";

interface Props {
  message: Message;
  isLastAssistant: boolean;
  isStreaming: boolean;
  onSelectChoice: (choice: string) => void;
  onRegenerate: () => void;
  onFeedback: (messageId: string, feedback: "up" | "down" | null) => void;
}

export const MessageBubble: React.FC<Props> = ({
  message,
  isLastAssistant,
  isStreaming,
  onSelectChoice,
  onRegenerate,
  onFeedback,
}) => {
  const theme = useTheme();
  const isUser = message.role === "user";
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [copiedCodeKey, setCopiedCodeKey] = useState<string | null>(null);
  const [toastOpen, setToastOpen] = useState(false);

  const handleCopyMessage = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopiedMsg(true);
    setToastOpen(true);
    setTimeout(() => setCopiedMsg(false), 1800);
  };

  const handleCopyCode = async (code: string, key: string) => {
    await navigator.clipboard.writeText(code);
    setCopiedCodeKey(key);
    setToastOpen(true);
    setTimeout(() => setCopiedCodeKey(null), 1800);
  };

  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: isUser ? "flex-end" : "flex-start",
        mb: 2.5,
      }}
    >
      <Box sx={{ maxWidth: isUser ? "75%" : "88%", width: isUser ? "auto" : "100%" }}>
        <Paper
          elevation={isUser ? 1 : 0}
          variant={isUser ? "elevation" : "outlined"}
          sx={{
            p: 2,
            bgcolor: isUser ? "primary.main" : "background.paper",
            color: isUser ? "primary.contrastText" : "text.primary",
            "& table": {
              borderCollapse: "collapse",
              width: "100%",
              my: 1.5,
            },
            "& th, & td": {
              border: `1px solid ${theme.palette.divider}`,
              px: 1.5,
              py: 0.75,
              textAlign: "left",
            },
            "& th": {
              bgcolor: theme.palette.mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
            },
            "& img": {
              maxWidth: "100%",
              borderRadius: 2,
              my: 1,
              display: "block",
            },
            "& a": {
              color: isUser ? "inherit" : "primary.main",
            },
          }}
        >
          {isUser ? (
            <Typography variant="body1" sx={{ whiteSpace: "pre-wrap" }}>
              {message.content}
            </Typography>
          ) : (
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                code({ className, children, ...props }) {
                  const match = /language-(\w+)/.exec(className || "");
                  const lang = match?.[1] || "";
                  const codeStr = String(children).replace(/\n$/, "");

                  if (lang === "chart") {
                    try {
                      const parsed = JSON.parse(codeStr) as ChartPayload;
                      if (parsed && parsed.type && Array.isArray(parsed.data)) {
                        return <ChartRenderer payload={parsed} />;
                      }
                    } catch {
                      if (isStreaming) {
                        return (
                          <Paper variant="outlined" sx={{ p: 2, my: 1 }}>
                            <Typography variant="caption" color="text.secondary">
                              Rendering chart...
                            </Typography>
                          </Paper>
                        );
                      }
                    }
                  }

                  if (match) {
                    const blockKey = `${lang}-${codeStr.slice(0, 24)}`;
                    return (
                      <Box sx={{ position: "relative", my: 1.5 }}>
                        <Box
                          sx={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            px: 1.5,
                            py: 0.5,
                            bgcolor:
                              theme.palette.mode === "dark" ? "#262936" : "#eaecef",
                            borderTopLeftRadius: 8,
                            borderTopRightRadius: 8,
                          }}
                        >
                          <Typography variant="caption" color="text.secondary">
                            {lang}
                          </Typography>
                          <Tooltip title="Copy code">
                            <IconButton
                              size="small"
                              onClick={() => handleCopyCode(codeStr, blockKey)}
                            >
                              {copiedCodeKey === blockKey ? (
                                <CheckIcon fontSize="inherit" color="success" />
                              ) : (
                                <ContentCopyIcon fontSize="inherit" />
                              )}
                            </IconButton>
                          </Tooltip>
                        </Box>
                        <SyntaxHighlighter
                          style={theme.palette.mode === "dark" ? oneDark : oneLight}
                          language={lang}
                          PreTag="div"
                          customStyle={{
                            margin: 0,
                            borderTopLeftRadius: 0,
                            borderTopRightRadius: 0,
                            borderBottomLeftRadius: 8,
                            borderBottomRightRadius: 8,
                          }}
                        >
                          {codeStr}
                        </SyntaxHighlighter>
                      </Box>
                    );
                  }

                  return (
                    <code
                      className={className}
                      style={{
                        backgroundColor:
                          theme.palette.mode === "dark"
                            ? "rgba(255,255,255,0.1)"
                            : "rgba(0,0,0,0.06)",
                        padding: "2px 6px",
                        borderRadius: 4,
                        fontSize: "0.875em",
                      }}
                      {...props}
                    >
                      {children}
                    </code>
                  );
                },
              }}
            >
              {message.content || (isStreaming ? "Thinking..." : "")}
            </ReactMarkdown>
          )}
        </Paper>

        {!isUser && !isStreaming && message.content && (
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 0.5 }}>
            <Tooltip title="Copy message">
              <IconButton size="small" onClick={handleCopyMessage}>
                {copiedMsg ? (
                  <CheckIcon fontSize="small" color="success" />
                ) : (
                  <ContentCopyIcon fontSize="small" />
                )}
              </IconButton>
            </Tooltip>

            {isLastAssistant && (
              <Tooltip title="Regenerate">
                <IconButton size="small" onClick={onRegenerate}>
                  <RefreshIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}

            <Tooltip title="Helpful">
              <IconButton
                size="small"
                color={message.feedback === "up" ? "primary" : "default"}
                onClick={() =>
                  onFeedback(message.id, message.feedback === "up" ? null : "up")
                }
              >
                {message.feedback === "up" ? (
                  <ThumbUpIcon fontSize="small" />
                ) : (
                  <ThumbUpOutlinedIcon fontSize="small" />
                )}
              </IconButton>
            </Tooltip>

            <Tooltip title="Not helpful">
              <IconButton
                size="small"
                color={message.feedback === "down" ? "error" : "default"}
                onClick={() =>
                  onFeedback(message.id, message.feedback === "down" ? null : "down")
                }
              >
                {message.feedback === "down" ? (
                  <ThumbDownIcon fontSize="small" />
                ) : (
                  <ThumbDownOutlinedIcon fontSize="small" />
                )}
              </IconButton>
            </Tooltip>
          </Box>
        )}

        {!isUser && message.choices && message.choices.length > 0 && !isStreaming && (
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 1 }}>
            {message.choices.map((choice) => (
              <Chip
                key={choice}
                label={choice}
                variant="outlined"
                color="primary"
                clickable
                onClick={() => onSelectChoice(choice)}
              />
            ))}
          </Box>
        )}
      </Box>

      <Snackbar
        open={toastOpen}
        autoHideDuration={1800}
        onClose={() => setToastOpen(false)}
        message="Copied to clipboard"
      />
    </Box>
  );
};
