import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

export interface ActivityEvent {
  id: string;
  reportReference: string;
  reportAddress: string;
  type: "status_change" | "assignment" | "new_report";
  description: string;
  actor: string | null;
  createdAt: string;
}

interface ActivityState {
  feed: ActivityEvent[];
  loading: boolean;
  error: string | null;
}

const initialState: ActivityState = {
  feed: [],
  loading: false,
  error: null,
};

export const fetchActivity = createAsyncThunk(
  "activity/fetch",
  async () => {
    const res = await fetch("/api/activity");
    if (!res.ok) throw new Error("Failed to fetch activity");
    return (await res.json()) as ActivityEvent[];
  }
);

const activitySlice = createSlice({
  name: "activity",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchActivity.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchActivity.fulfilled, (state, action) => { state.feed = action.payload; state.loading = false; })
      .addCase(fetchActivity.rejected, (state) => { state.loading = false; state.error = "Could not load activity."; });
  },
});

export default activitySlice.reducer;
