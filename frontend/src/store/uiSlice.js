import { createSlice } from '@reduxjs/toolkit';

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    globalLoading: false,
    notification: null,
  },
  reducers: {
    setGlobalLoading: (state, action) => {
      state.globalLoading = action.payload;
    },
    showNotification: (state, action) => {
      state.notification = {
        id: Date.now(),
        type: action.payload.type || 'info',
        message: action.payload.message,
      };
    },
    clearNotification: (state) => {
      state.notification = null;
    },
  },
});

export const { setGlobalLoading, showNotification, clearNotification } = uiSlice.actions;
export default uiSlice.reducer;
