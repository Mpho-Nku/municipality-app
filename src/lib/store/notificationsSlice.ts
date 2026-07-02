import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  read: boolean;
  createdAt: string;
}

interface NotificationsState {
  items: AppNotification[];
  loading: boolean;
  error: string | null;
}

const initialState: NotificationsState = {
  items: [],
  loading: false,
  error: null,
};

export const fetchNotifications = createAsyncThunk(
  "notifications/fetch",
  async () => {
    const res = await fetch("/api/notifications");
    if (!res.ok) throw new Error("Failed to fetch");
    return (await res.json()) as AppNotification[];
  }
);

export const markAllRead = createAsyncThunk("notifications/markAllRead", async () => {
  await fetch("/api/notifications", { method: "PATCH" });
});

const notificationsSlice = createSlice({
  name: "notifications",
  initialState,
  reducers: {
    markOneRead(state, action: PayloadAction<string>) {
      const n = state.items.find((i) => i.id === action.payload);
      if (n) n.read = true;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchNotifications.fulfilled, (state, action) => { state.items = action.payload; state.loading = false; })
      .addCase(fetchNotifications.rejected, (state) => { state.loading = false; state.error = "Could not load notifications."; })
      .addCase(markAllRead.fulfilled, (state) => { state.items.forEach((n) => { n.read = true; }); });
  },
});

export const { markOneRead } = notificationsSlice.actions;
export default notificationsSlice.reducer;

export const selectUnreadCount = (state: { notifications: NotificationsState }) =>
  state.notifications.items.filter((n) => !n.read).length;
