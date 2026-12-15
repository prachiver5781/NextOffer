import { configureStore } from "@reduxjs/toolkit";
import goalsReducer from "./slices/goalsSlice";
import progressReducer from "./slices/progressSlice";

export function createAppStore(preloadedState) {
  return configureStore({
    reducer: {
      goals: goalsReducer,
      progress: progressReducer
    },
    preloadedState
  });
}

const store = createAppStore();

export default store;
