import React, { useEffect, useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Select,
  Switch,
  TextField,
} from "@mui/material";
import { useAuthStore } from "../store/useAuthStore";

interface Props {
  open: boolean;
  onClose: () => void;
}

export const SettingsDialog: React.FC<Props> = ({ open, onClose }) => {
  const { user, updateSettings } = useAuthStore();
  const [displayName, setDisplayName] = useState(user?.display_name || "");
  const [themePref, setThemePref] = useState<"light" | "dark">(user?.theme_preference || "light");
  const [modelPref, setModelPref] = useState(user?.model_preference || "gpt-4o-mini");
  const [tonePref, setTonePref] = useState<"balanced" | "concise" | "creative" | "technical">(
    user?.tone_preference || "balanced"
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user && open) {
      setDisplayName(user.display_name);
      setThemePref(user.theme_preference);
      setModelPref(user.model_preference);
      setTonePref(user.tone_preference);
    }
  }, [user, open]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateSettings({
        display_name: displayName.trim() || user?.display_name,
        theme_preference: themePref,
        model_preference: modelPref,
        tone_preference: tonePref,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>User Settings</DialogTitle>
      <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: "12px !important" }}>
        <TextField
          label="Display Name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          fullWidth
        />
        <FormControl fullWidth>
          <InputLabel>Model</InputLabel>
          <Select
            label="Model"
            value={modelPref}
            onChange={(e) => setModelPref(e.target.value)}
          >
            <MenuItem value="gemini-3.5-flash-lite">gemini-3.5-flash-lite</MenuItem>
            <MenuItem value="gemini-3-flash-preview">gemini-3-flash-preview</MenuItem>
            <MenuItem value="gemini-2.5-pro">gemini-2.5-pro</MenuItem>
            <MenuItem value="gpt-4o-mini">gpt-4o-mini</MenuItem>
            <MenuItem value="gpt-4o">gpt-4o</MenuItem>
            <MenuItem value="offline-mock">offline-mock</MenuItem>
          </Select>
        </FormControl>
        <FormControl fullWidth>
          <InputLabel>Tone</InputLabel>
          <Select
            label="Tone"
            value={tonePref}
            onChange={(e) =>
              setTonePref(e.target.value as "balanced" | "concise" | "creative" | "technical")
            }
          >
            <MenuItem value="balanced">Balanced</MenuItem>
            <MenuItem value="concise">Concise</MenuItem>
            <MenuItem value="creative">Creative</MenuItem>
            <MenuItem value="technical">Technical</MenuItem>
          </Select>
        </FormControl>
        <FormControlLabel
          control={
            <Switch
              checked={themePref === "dark"}
              onChange={(e) => setThemePref(e.target.checked ? "dark" : "light")}
            />
          }
          label="Dark Mode"
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={handleSave} disabled={saving}>
          {saving ? "Saving..." : "Save"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
