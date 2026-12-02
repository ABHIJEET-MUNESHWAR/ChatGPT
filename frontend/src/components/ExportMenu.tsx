import React, { useState } from "react";
import { IconButton, Menu, MenuItem, Tooltip } from "@mui/material";
import DownloadIcon from "@mui/icons-material/Download";
import { apiClient } from "../api/client";

interface Props {
  conversationId: string | null;
}

export const ExportMenu: React.FC<Props> = ({ conversationId }) => {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const handleExport = async (format: "md" | "json") => {
    setAnchorEl(null);
    if (!conversationId) return;
    await apiClient.exportConversation(conversationId, format);
  };

  return (
    <>
      <Tooltip title="Export conversation">
        <span>
          <IconButton
            disabled={!conversationId}
            onClick={(e) => setAnchorEl(e.currentTarget)}
          >
            <DownloadIcon />
          </IconButton>
        </span>
      </Tooltip>
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
      >
        <MenuItem onClick={() => handleExport("md")}>Export as Markdown (.md)</MenuItem>
        <MenuItem onClick={() => handleExport("json")}>Export as JSON (.json)</MenuItem>
      </Menu>
    </>
  );
};
