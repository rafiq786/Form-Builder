import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { FormField, FormSchema } from '../../types/form';

export const loadFormsFromLocalStorage = (): FormSchema[] => {
  const savedForms = localStorage.getItem('savedForms');
  return savedForms ? JSON.parse(savedForms) : [];
};

interface FormManagementState {
  forms: FormSchema[];
}

const initialState: FormManagementState = {
  forms: loadFormsFromLocalStorage(),
};

export const formManagementSlice = createSlice({
  name: 'formManagement',
  initialState,
  reducers: {
    saveForm: (state, action: PayloadAction<{ name: string; fields: FormField[] }>) => {
      const newForm: FormSchema = {
        id: `form-${Date.now()}`,
        name: action.payload.name,
        createdAt: new Date().toISOString(),
        fields: action.payload.fields,
      };
      state.forms.push(newForm);
      localStorage.setItem('savedForms', JSON.stringify(state.forms));
    },
    deleteForm: (state, action: PayloadAction<string>) => {
      state.forms = state.forms.filter(form => form.id !== action.payload);
      localStorage.setItem('savedForms', JSON.stringify(state.forms));
    },
  },
});

export const { saveForm, deleteForm } = formManagementSlice.actions;
export default formManagementSlice.reducer;