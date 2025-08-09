import { FormField } from '../src/types/form';

export const validateField = (field: FormField, value: any): string | null => {
  if (field.required && (value === undefined || value === null || value === '')) {
    return field.validations?.find(v => v.type === 'required')?.message || 'This field is required';
  }
  
  if (field.validations) {
    for (const validation of field.validations) {
      switch (validation.type) {
        case 'minLength':
          if (value && value.length < (validation.value as number)) {
            return validation.message;
          }
          break;
        case 'maxLength':
          if (value && value.length > (validation.value as number)) {
            return validation.message;
          }
          break;
        case 'email':
          if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
            return validation.message;
          }
          break;
        case 'password':
          if (value && (value.length < 8 || !/\d/.test(value))) {
            return validation.message;
          }
          break;
      }
    }
  }
  
  return null;
};

export const validateForm = (fields: FormField[], formData: Record<string, any>) => {
  const errors: Record<string, string> = {};
  let isValid = true;
  
  fields.forEach(field => {
    const error = validateField(field, formData[field.id]);
    if (error) {
      errors[field.id] = error;
      isValid = false;
    }
  });
  
  return { errors, isValid };
};