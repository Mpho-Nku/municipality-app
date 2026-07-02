import { configureStore } from "@reduxjs/toolkit";
import notificationsReducer from "./notificationsSlice";
import activityReducer from "./activitySlice";
import uiReducer from "./uiSlice";

export const store = configureStore({
  reducer: {
    notifications: notificationsReducer,
    activity: activityReducer,
    ui: uiReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
