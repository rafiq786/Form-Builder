import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { FieldType, FormField, ValidationRule } from '../../types/form';

interface FormBuilderState {
  fields: FormField[];
  currentFieldId: string | null;
}

const initialState: FormBuilderState = {
  fields: [],
  currentFieldId: null,
};

export const formBuilderSlice = createSlice({
  name: 'formBuilder',
  initialState,
  reducers: {
    addField: (state, action: PayloadAction<{ type: FieldType }>) => {
      const newField: FormField = {
        id: `field-${Date.now()}`,
        type: action.payload.type,
        label: '',
        required: false,
        defaultValue: '',
      };
      state.fields.push(newField);
      state.currentFieldId = newField.id;
    },
    updateField: (state, action: PayloadAction<{ id: string; updates: Partial<FormField> }>) => {
      const index = state.fields.findIndex(f => f.id === action.payload.id);
      if (index !== -1) {
        state.fields[index] = { ...state.fields[index], ...action.payload.updates };
      }
    },
    removeField: (state, action: PayloadAction<string>) => {
      state.fields = state.fields.filter(f => f.id !== action.payload);
    },
    reorderFields: (state, action: PayloadAction<{ startIndex: number; endIndex: number }>) => {
      const result = Array.from(state.fields);
      const [removed] = result.splice(action.payload.startIndex, 1);
      result.splice(action.payload.endIndex, 0, removed);
      state.fields = result;
    },
    setCurrentField: (state, action: PayloadAction<string | null>) => {
      state.currentFieldId = action.payload;
    },
    resetFormBuilder: () => initialState,
  },
});

export const { 
  addField, 
  updateField, 
  removeField, 
  reorderFields, 
  setCurrentField,
  resetFormBuilder 
} = formBuilderSlice.actions;

export default formBuilderSlice.reducer;