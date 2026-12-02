import React, { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Paper,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import { useAuthStore } from "../store/useAuthStore";

export const AuthPage: React.FC = () => {
  const [tab, setTab] = useState<0 | 1>(0);
  const [email, setEmail] = useState("demo@example.com");
  const [password, setPassword] = useState("demo1234");
  const [displayName, setDisplayName] = useState("");
  const { login, register, loading, error, clearError } = useAuthStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (tab === 0) {
        await login(email, password);
      } else {
        await register(email, password, displayName || "User");
      }
    } catch {
      // handled in store
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        bgcolor: "background.default",
        p: 2,
      }}
    >
      <Paper elevation={3} sx={{ maxWidth: 420, width: "100%", p: 4 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 2 }}>
          <SmartToyIcon color="primary" fontSize="large" />
          <Typography variant="h5" fontWeight={700}>
            ChatGPT Clone
          </Typography>
        </Box>

        <Tabs
          value={tab}
          onChange={(_, v) => {
            clearError();
            setTab(v);
            if (v === 1 && email === "demo@example.com") {
              setEmail("");
              setPassword("");
            }
          }}
          sx={{ mb: 2 }}
        >
          <Tab label="Log In" />
          <Tab label="Register" />
        </Tabs>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit} sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {tab === 1 && (
            <TextField
              label="Display Name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
              fullWidth
            />
          )}
          <TextField
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            fullWidth
          />
          <TextField
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            fullWidth
          />
          <Button type="submit" variant="contained" size="large" disabled={loading}>
            {loading ? "Please wait..." : tab === 0 ? "Log In" : "Create Account"}
          </Button>
        </Box>

        {tab === 0 && (
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 2 }}>
            Demo account prefilled: <code>demo@example.com</code> / <code>demo1234</code>
          </Typography>
        )}
      </Paper>
    </Box>
  );
};
