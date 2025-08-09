export type FieldType = 'text' | 'number' | 'textarea' | 'select' | 'radio' | 'checkbox' | 'date';

export type ValidationType = 'required' | 'minLength' | 'maxLength' | 'email' | 'password';

export interface ValidationRule {
  type: ValidationType;
  value?: number | string;
  message: string;
}
export interface FormField {
  id: string;
  type: FieldType;
  label: string;
  required: boolean;
  defaultValue?: string;
  options?: string[];
  validations?: ValidationRule[];
  isDerived?: boolean;
  parentFields?: string[];
  derivationLogic?: string;
}

export interface FormSchema {
  id: string;
  name: string;
  createdAt: string;
  fields: FormField[];
}