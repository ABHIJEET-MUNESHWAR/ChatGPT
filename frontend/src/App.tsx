import React, { useEffect, useMemo, useState } from "react";
import {
  AppBar,
  Box,
  CssBaseline,
  IconButton,
  ThemeProvider,
  Toolbar,
  Tooltip,
  Typography,
} from "@mui/material";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import { buildTheme } from "./theme/theme";
import { useAuthStore } from "./store/useAuthStore";
import { useChatStore } from "./store/useChatStore";
import { AuthPage } from "./components/AuthPage";
import { Sidebar } from "./components/Sidebar";
import { ChatArea } from "./components/ChatArea";
import { ExportMenu } from "./components/ExportMenu";
import { SettingsDialog } from "./components/SettingsDialog";

export const App: React.FC = () => {
  const { user, token, hydrate, updateSettings } = useAuthStore();
  const { conversations, activeConversationId } = useChatStore();
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const mode = user?.theme_preference || "light";
  const theme = useMemo(() => buildTheme(mode), [mode]);

  const activeConv = conversations.find((c) => c.id === activeConversationId);

  const handleToggleTheme = async () => {
    const next = mode === "light" ? "dark" : "light";
    await updateSettings({ theme_preference: next });
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {!token || !user ? (
        <AuthPage />
      ) : (
        <Box sx={{ display: "flex", height: "100vh", overflow: "hidden" }}>
          <Sidebar onOpenSettings={() => setSettingsOpen(true)} />
          <Box sx={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
            <AppBar position="static" color="default" elevation={0} sx={{ borderBottom: 1, borderColor: "divider" }}>
              <Toolbar sx={{ justifyContent: "space-between" }}>
                <Typography variant="h6" fontWeight={600} noWrap>
                  {activeConv ? activeConv.title : "ChatGPT Clone"}
                </Typography>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <ExportMenu conversationId={activeConversationId} />
                  <Tooltip title={`Switch to ${mode === "light" ? "dark" : "light"} mode`}>
                    <IconButton onClick={handleToggleTheme}>
                      {mode === "light" ? <DarkModeIcon /> : <LightModeIcon />}
                    </IconButton>
                  </Tooltip>
                </Box>
              </Toolbar>
            </AppBar>
            <ChatArea />
          </Box>
          <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
        </Box>
      )}
    </ThemeProvider>
  );
};

export default App;
