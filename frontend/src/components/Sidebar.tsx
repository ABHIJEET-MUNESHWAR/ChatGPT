import React, { useEffect, useState } from "react";
import {
  Box,
  Button,
  Divider,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  List,
  ListItemButton,
  ListItemText,
  MenuItem,
  Select,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import SearchIcon from "@mui/icons-material/Search";
import ClearIcon from "@mui/icons-material/Clear";
import SettingsIcon from "@mui/icons-material/Settings";
import LogoutIcon from "@mui/icons-material/Logout";
import { useChatStore } from "../store/useChatStore";
import { useAuthStore } from "../store/useAuthStore";

interface Props {
  onOpenSettings: () => void;
}

export const Sidebar: React.FC<Props> = ({ onOpenSettings }) => {
  const {
    conversations,
    activeConversationId,
    searchQuery,
    sortOrder,
    dateFilter,
    setSearchQuery,
    setSortOrder,
    setDateFilter,
    fetchConversations,
    selectConversation,
    createConversation,
    renameConversation,
    deleteConversation,
    reset,
  } = useChatStore();
  const { user, logout } = useAuthStore();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      fetchConversations();
    }, 180);
    return () => clearTimeout(t);
  }, [searchQuery, sortOrder, dateFilter, fetchConversations]);

  const startEdit = (id: string, title: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(id);
    setEditTitle(title);
  };

  const commitEdit = async (id: string, e?: React.FormEvent | React.MouseEvent) => {
    e?.stopPropagation();
    e?.preventDefault();
    if (editTitle.trim()) {
      await renameConversation(id, editTitle.trim());
    }
    setEditingId(null);
  };

  return (
    <Box
      sx={{
        width: 290,
        flexShrink: 0,
        borderRight: 1,
        borderColor: "divider",
        display: "flex",
        flexDirection: "column",
        height: "100vh",
        bgcolor: "background.paper",
      }}
    >
      <Box sx={{ p: 2, display: "flex", flexDirection: "column", gap: 1.5 }}>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          fullWidth
          onClick={() => createConversation("New Chat")}
        >
          New Chat
        </Button>

        <TextField
          size="small"
          placeholder="Search conversations..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
            endAdornment: searchQuery ? (
              <InputAdornment position="end">
                <IconButton size="small" onClick={() => setSearchQuery("")}>
                  <ClearIcon fontSize="small" />
                </IconButton>
              </InputAdornment>
            ) : null,
          }}
        />

        <Box sx={{ display: "flex", gap: 1 }}>
          <FormControl size="small" fullWidth>
            <InputLabel>Date</InputLabel>
            <Select
              label="Date"
              value={dateFilter}
              onChange={(e) =>
                setDateFilter(e.target.value as "all" | "today" | "7d" | "30d")
              }
            >
              <MenuItem value="all">All Time</MenuItem>
              <MenuItem value="today">Today</MenuItem>
              <MenuItem value="7d">Last 7d</MenuItem>
              <MenuItem value="30d">Last 30d</MenuItem>
            </Select>
          </FormControl>
          <FormControl size="small" fullWidth>
            <InputLabel>Sort</InputLabel>
            <Select
              label="Sort"
              value={sortOrder}
              onChange={(e) =>
                setSortOrder(e.target.value as "newest" | "oldest" | "title")
              }
            >
              <MenuItem value="newest">Newest</MenuItem>
              <MenuItem value="oldest">Oldest</MenuItem>
              <MenuItem value="title">A–Z</MenuItem>
            </Select>
          </FormControl>
        </Box>
      </Box>

      <Divider />

      <List sx={{ flex: 1, overflowY: "auto", px: 1 }}>
        {conversations.length === 0 ? (
          <Box sx={{ p: 2, textAlign: "center" }}>
            <Typography variant="body2" color="text.secondary">
              No conversations found.
            </Typography>
            {searchQuery && (
              <Button size="small" onClick={() => setSearchQuery("")} sx={{ mt: 1 }}>
                Clear filter
              </Button>
            )}
          </Box>
        ) : (
          conversations.map((conv) => (
            <ListItemButton
              key={conv.id}
              selected={conv.id === activeConversationId}
              onClick={() => selectConversation(conv.id)}
              sx={{ borderRadius: 2, mb: 0.5, pr: 1 }}
            >
              {editingId === conv.id ? (
                <Box
                  component="form"
                  onSubmit={(e) => commitEdit(conv.id, e)}
                  onClick={(e) => e.stopPropagation()}
                  sx={{ display: "flex", alignItems: "center", width: "100%", gap: 0.5 }}
                >
                  <TextField
                    size="small"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    autoFocus
                    fullWidth
                  />
                  <IconButton size="small" type="submit" color="primary">
                    <CheckIcon fontSize="small" />
                  </IconButton>
                  <IconButton size="small" onClick={() => setEditingId(null)}>
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </Box>
              ) : (
                <>
                  <ListItemText
                    primary={conv.title}
                    primaryTypographyProps={{
                      noWrap: true,
                      variant: "body2",
                      fontWeight: conv.id === activeConversationId ? 600 : 400,
                    }}
                  />
                  <Tooltip title="Rename">
                    <IconButton
                      size="small"
                      onClick={(e) => startEdit(conv.id, conv.title, e)}
                    >
                      <EditOutlinedIcon fontSize="inherit" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Delete">
                    <IconButton
                      size="small"
                      color="error"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteConversation(conv.id);
                      }}
                    >
                      <DeleteOutlineIcon fontSize="inherit" />
                    </IconButton>
                  </Tooltip>
                </>
              )}
            </ListItemButton>
          ))
        )}
      </List>

      <Divider />

      <Box
        sx={{
          p: 1.5,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" fontWeight={600} noWrap>
            {user?.display_name}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap>
            {user?.tone_preference} · {user?.model_preference}
          </Typography>
        </Box>
        <Box>
          <Tooltip title="Settings">
            <IconButton size="small" onClick={onOpenSettings}>
              <SettingsIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Log out">
            <IconButton
              size="small"
              onClick={async () => {
                reset();
                await logout();
              }}
            >
              <LogoutIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>
    </Box>
  );
};
