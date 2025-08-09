import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useParams, useNavigate } from 'react-router-dom';
import { RootState } from '../../store';
import { 
  Box, 
  Button, 
  TextField, 
  Typography, 
  Select, 
  MenuItem, 
  FormControl, 
  InputLabel, 
  Radio, 
  RadioGroup, 
  FormControlLabel, 
  Checkbox, 
  FormHelperText,
  Paper,
  Divider,
  Chip,
  Alert,
  IconButton,
  Tooltip
} from '@mui/material';
import { 
  ArrowBack as ArrowBackIcon,
  Send as SendIcon,
  Lock as LockIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon
} from '@mui/icons-material';
import { FormSchema, FormField, ValidationRule } from '../../types/form';
import { loadFormsFromLocalStorage } from '../../features/formManagement/formManagementSlice';

const FormPreviewPage = () => {
  const { formId } = useParams();
  const navigate = useNavigate();
  const { fields } = useSelector((state: RootState) => state.formBuilder);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formSchema, setFormSchema] = useState<FormSchema | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  
  useEffect(() => {
    if (formId) {
      const savedForms = loadFormsFromLocalStorage();
      const foundForm = savedForms.find((form: FormSchema) => form.id === formId);
      if (foundForm) {
        setFormSchema(foundForm);
      } else {
        navigate('/myforms');
      }
    }
  }, [formId, navigate]);
  
  const fieldsToRender = formId ? formSchema?.fields || [] : fields;
  
  const handleChange = (fieldId: string, value: any) => {
    setFormData(prev => ({ ...prev, [fieldId]: value }));
    
    // Clear error when user starts typing
    if (errors[fieldId]) {
      setErrors(prev => ({ ...prev, [fieldId]: '' }));
    }
    
    // Auto-update derived fields
    if (fieldsToRender) {
      const derivedFields = fieldsToRender.filter((f: FormField) => f.isDerived && f.parentFields?.includes(fieldId));
      derivedFields.forEach((field: FormField) => {
        if (field.derivationLogic) {
          try {
            // Safely evaluate derived field logic
            const derivedValue = new Function(
              ...(field.parentFields || []),
              `return ${field.derivationLogic}`
            )(...(field.parentFields || []).map((id: string) => formData[id]));
            
            setFormData(prev => ({ ...prev, [field.id]: derivedValue }));
          } catch (e) {
            console.error('Error calculating derived field:', e);
          }
        }
      });
    }
  };
  
  const validateField = (field: FormField, value: any): string | null => {
    if (field.required && (value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0))) {
      return field.validations?.find((v: ValidationRule) => v.type === 'required')?.message || 'This field is required';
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
  
  const handleSubmit = () => {
    const newErrors: Record<string, string> = {};
    let isValid = true;
    
    if (fieldsToRender) {
      fieldsToRender.forEach((field: FormField) => {
        const error = validateField(field, formData[field.id]);
        if (error) {
          newErrors[field.id] = error;
          isValid = false;
        }
      });
    }
    
    setErrors(newErrors);
    
    if (isValid) {
      setSubmitSuccess(true);
      setTimeout(() => setSubmitSuccess(false), 3000);
      console.log('Form data:', formData);
    }
  };
  
  const renderField = (field: FormField) => {
    const error = errors[field.id];
    const value = formData[field.id] ?? field.defaultValue ?? '';
    
    switch (field.type) {
      case 'text':
      case 'number':
        return (
          <TextField
            key={field.id}
            label={field.label}
            type={field.type}
            value={value}
            onChange={(e) => handleChange(field.id, e.target.value)}
            fullWidth
            required={field.required}
            error={!!error}
            helperText={error}
            sx={{ mb: 3 }}
            InputProps={{
              sx: {
                borderRadius: 2,
                bgcolor: 'background.paper'
              }
            }}
          />
        );
      case 'date':
        return (
          <TextField
            key={field.id}
            label={field.label}
            type="date"
            value={value}
            onChange={(e) => handleChange(field.id, e.target.value)}
            fullWidth
            required={field.required}
            error={!!error}
            helperText={error}
            sx={{ mb: 3 }}
            InputLabelProps={{ shrink: true }}
            InputProps={{
              sx: {
                borderRadius: 2,
                bgcolor: 'background.paper'
              }
            }}
          />
        );
      case 'textarea':
        return (
          <TextField
            key={field.id}
            label={field.label}
            value={value}
            onChange={(e) => handleChange(field.id, e.target.value)}
            fullWidth
            required={field.required}
            error={!!error}
            helperText={error}
            multiline
            rows={4}
            sx={{ mb: 3 }}
            InputProps={{
              sx: {
                borderRadius: 2,
                bgcolor: 'background.paper'
              }
            }}
          />
        );
      case 'select':
        return (
          <FormControl 
            key={field.id} 
            fullWidth 
            sx={{ mb: 3 }} 
            error={!!error}
          >
            <InputLabel>{field.label}</InputLabel>
            <Select
              value={value}
              label={field.label}
              onChange={(e) => handleChange(field.id, e.target.value)}
              required={field.required}
              sx={{
                borderRadius: 2,
                bgcolor: 'background.paper'
              }}
            >
              {field.options?.map((option: string, index: number) => (
                <MenuItem key={index} value={option}>{option}</MenuItem>
              ))}
            </Select>
            {error && <FormHelperText sx={{ ml: 0 }}>{error}</FormHelperText>}
          </FormControl>
        );
      case 'radio':
        return (
          <FormControl 
            key={field.id} 
            component="fieldset" 
            sx={{ mb: 3 }} 
            error={!!error}
          >
            <Typography 
              component="legend" 
              sx={{ 
                mb: 1,
                fontWeight: 500,
                color: error ? 'error.main' : 'text.primary'
              }}
            >
              {field.label}
              {field.required && (
                <span style={{ color: 'red', marginLeft: 4 }}>*</span>
              )}
            </Typography>
            <RadioGroup
              value={value}
              onChange={(e) => handleChange(field.id, e.target.value)}
              sx={{ gap: 1 }}
            >
              {field.options?.map((option: string, index: number) => (
                <FormControlLabel 
                  key={index} 
                  value={option} 
                  control={<Radio />} 
                  label={option} 
                  sx={{
                    '& .MuiFormControlLabel-label': {
                      fontSize: '0.875rem'
                    }
                  }}
                />
              ))}
            </RadioGroup>
            {error && <FormHelperText sx={{ ml: 0 }}>{error}</FormHelperText>}
          </FormControl>
        );
      case 'checkbox':
        return (
          <FormControl 
            key={field.id} 
            component="fieldset" 
            sx={{ mb: 3 }} 
            error={!!error}
          >
            <Typography 
              component="legend" 
              sx={{ 
                mb: 1,
                fontWeight: 500,
                color: error ? 'error.main' : 'text.primary'
              }}
            >
              {field.label}
              {field.required && (
                <span style={{ color: 'red', marginLeft: 4 }}>*</span>
              )}
            </Typography>
            {field.options?.map((option: string, index: number) => (
              <FormControlLabel
                key={index}
                control={
                  <Checkbox
                    checked={Array.isArray(value) ? value.includes(option) : false}
                    onChange={(e) => {
                      const newValue = Array.isArray(value) ? [...value] : [];
                      if (e.target.checked) {
                        newValue.push(option);
                      } else {
                        const optionIndex = newValue.indexOf(option);
                        if (optionIndex > -1) {
                          newValue.splice(optionIndex, 1);
                        }
                      }
                      handleChange(field.id, newValue);
                    }}
                  />
                }
                label={option}
                sx={{
                  '& .MuiFormControlLabel-label': {
                    fontSize: '0.875rem'
                  }
                }}
              />
            ))}
            {error && <FormHelperText sx={{ ml: 0 }}>{error}</FormHelperText>}
          </FormControl>
        );
      default:
        return null;
    }
  };
  
  return (
    <Box sx={{ 
      p: { xs: 2, md: 4 },
      backgroundColor: '#f8fafc',
      minHeight: '100vh'
    }}>
      <Box sx={{
        maxWidth: 800,
        mx: 'auto',
        bgcolor: 'background.paper',
        borderRadius: 3,
        boxShadow: '0px 2px 10px rgba(0, 0, 0, 0.05)',
        p: { xs: 3, md: 4 },
        overflow: 'hidden'
      }}>
        <Box sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 4,
          pb: 2,
          borderBottom: '1px solid',
          borderColor: 'divider'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <IconButton 
              onClick={() => navigate(-1)}
              sx={{
                bgcolor: 'primary.light',
                '&:hover': {
                  bgcolor: 'primary.main',
                  color: 'primary.contrastText'
                }
              }}
            >
              <ArrowBackIcon />
            </IconButton>
            <Typography variant="h4" sx={{ 
              fontWeight: 700,
              color: 'primary.main'
            }}>
              {formSchema ? formSchema.name : 'Form Preview'}
            </Typography>
          </Box>
          {fieldsToRender && fieldsToRender.length > 0 && (
            <Chip
              label={`${fieldsToRender.length} field${fieldsToRender.length !== 1 ? 's' : ''}`}
              color="info"
              size="small"
              sx={{ fontWeight: 600 }}
            />
          )}
        </Box>
        
        {submitSuccess && (
          <Alert 
            severity="success" 
            sx={{ 
              mb: 3,
              borderRadius: 2,
              borderLeft: '4px solid',
              borderColor: 'success.main'
            }}
            onClose={() => setSubmitSuccess(false)}
          >
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              <CheckCircleIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
              Form submitted successfully!
            </Typography>
          </Alert>
        )}
        
        {fieldsToRender && fieldsToRender.length > 0 ? (
          <>
            <Paper elevation={0} sx={{ 
              p: 3,
              mb: 4,
              bgcolor: 'grey.50',
              borderRadius: 2,
              borderLeft: '4px solid',
              borderColor: 'primary.main'
            }}>
              <Typography variant="body1" sx={{ fontWeight: 500 }}>
                Please fill out all required fields marked with <span style={{ color: 'red' }}>*</span>
              </Typography>
            </Paper>
            
            <Box sx={{ 
              display: 'flex',
              flexDirection: 'column',
              gap: 3
            }}>
              {fieldsToRender.map((field: FormField) => (
                <Box key={field.id}>
                  {field.isDerived ? (
                    <TextField
                      label={field.label}
                      value={formData[field.id] ?? ''}
                      fullWidth
                      sx={{ mb: 2 }}
                      InputProps={{
                        readOnly: true,
                        startAdornment: (
                          <LockIcon 
                            color="disabled" 
                            sx={{ mr: 1 }} 
                          />
                        ),
                        sx: {
                          borderRadius: 2,
                          bgcolor: 'background.paper'
                        }
                      }}
                      helperText="This field is automatically calculated"
                    />
                  ) : (
                    renderField(field)
                  )}
                </Box>
              ))}
            </Box>
            
            <Divider sx={{ my: 4 }} />
            
            <Box sx={{ 
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 2
            }}>
              <Button
                variant="outlined"
                onClick={() => {
                  setFormData({});
                  setErrors({});
                }}
                sx={{
                  borderRadius: 2,
                  px: 4,
                  textTransform: 'none',
                  fontWeight: 600
                }}
              >
                Clear Form
              </Button>
              <Button
                variant="contained"
                color="primary"
                onClick={handleSubmit}
                startIcon={<SendIcon />}
                sx={{
                  borderRadius: 2,
                  px: 4,
                  textTransform: 'none',
                  fontWeight: 600,
                  boxShadow: 'none',
                  '&:hover': {
                    boxShadow: 'none'
                  }
                }}
              >
                Submit Form
              </Button>
            </Box>
          </>
        ) : (
          <Paper elevation={0} sx={{ 
            p: 4,
            textAlign: 'center',
            bgcolor: 'grey.50',
            borderRadius: 2
          }}>
            <ErrorIcon color="disabled" sx={{ fontSize: 48, mb: 2 }} />
            <Typography variant="h6" sx={{ mb: 1, fontWeight: 600 }}>
              No Fields to Display
            </Typography>
            <Typography variant="body1" color="text.secondary">
              {formId ? 
                'This form has no fields configured yet.' : 
                'Add fields in the form builder first to see the preview.'
              }
            </Typography>
            <Button
              variant="outlined"
              sx={{ mt: 3 }}
              onClick={() => navigate('/builder')}
            >
              Go to Form Builder
            </Button>
          </Paper>
        )}
      </Box>
    </Box>
  );
};

export default FormPreviewPage;