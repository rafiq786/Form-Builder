import { configureStore } from '@reduxjs/toolkit';
import formBuilderReducer from './features/formBuilder/formBuilderSlice';
import formManagementReducer from './features/formManagement/formManagementSlice';

export const store = configureStore({
  reducer: {
    formBuilder: formBuilderReducer,
    formManagement: formManagementReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;