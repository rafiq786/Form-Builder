import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { DndContext, closestCenter, DragEndEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { FieldType, FormField, ValidationType, ValidationRule } from '../../types/form';
import { addField, updateField, removeField, reorderFields, setCurrentField } from '../../features/formBuilder/formBuilderSlice';
import { saveForm } from '../../features/formManagement/formManagementSlice';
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
  Switch, 
  FormGroup, 
  FormControlLabel, 
  Divider, 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions,
  Alert,
  List,
  ListItem,
  ListItemText,
  Paper,
  Chip,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  Delete as DeleteIcon,
  Add as AddIcon,
  DragHandle as DragHandleIcon,
  Save as SaveIcon,
  Edit as EditIcon,
  CheckCircle as CheckCircleIcon,
  Warning as WarningIcon
} from '@mui/icons-material';

const fieldTypes: { value: FieldType; label: string; icon: React.ReactNode }[] = [
  { value: 'text', label: 'Text', icon: 'T' },
  { value: 'number', label: 'Number', icon: '1' },
  { value: 'textarea', label: 'Textarea', icon: '¶' },
  { value: 'select', label: 'Select', icon: '▼' },
  { value: 'radio', label: 'Radio', icon: '○' },
  { value: 'checkbox', label: 'Checkbox', icon: '☑' },
  { value: 'date', label: 'Date', icon: '📅' },
];

const validationTypes: { value: ValidationType; label: string }[] = [
  { value: 'required', label: 'Required' },
  { value: 'minLength', label: 'Min Length' },
  { value: 'maxLength', label: 'Max Length' },
  { value: 'email', label: 'Email' },
  { value: 'password', label: 'Password' },
];

const createValidation = (type: ValidationType): ValidationRule => {
  const base = { 
    type,
    message: `${type} validation failed` 
  };
  if (type === 'minLength' || type === 'maxLength') {
    return { ...base, value: 5 };
  }
  return base;
};

const SortableItem = ({ id, children, onSelect, onDelete }: { 
  id: string, 
  children: React.ReactNode,
  onSelect: (id: string) => void,
  onDelete: (id: string) => void
}) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <Paper
      ref={setNodeRef}
      style={style}
      {...attributes}
      elevation={1}
      sx={{
        p: 1.5,
        mb: 1,
        display: 'flex',
        alignItems: 'center',
        cursor: 'move',
        bgcolor: 'background.paper',
        '&:hover': {
          bgcolor: 'action.hover',
          boxShadow: 2
        },
        transition: 'all 0.2s ease'
      }}
      onClick={() => onSelect(id)}
    >
      <DragHandleIcon 
        sx={{ 
          mr: 1, 
          color: 'action.active',
          cursor: 'grab'
        }} 
        {...listeners}
      />
      <Box sx={{ flexGrow: 1 }}>
        {children}
      </Box>
      <IconButton 
        color="error" 
        size="small"
        onClick={(e) => {
          e.stopPropagation();
          onDelete(id);
        }}
      >
        <DeleteIcon fontSize="small" />
      </IconButton>
    </Paper>
  );
};

const FormBuilderPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { fields } = useSelector((state: RootState) => state.formBuilder);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [formName, setFormName] = useState('');
  const [creationErrors, setCreationErrors] = useState<string[]>([]);
  const [canSave, setCanSave] = useState(false);

  useEffect(() => {
    const errors: string[] = [];

    if (!formName.trim()) {
      errors.push("Form name is required");
    }

    if (fields.length === 0) {
      errors.push("Form must contain at least one field");
    }

    fields.forEach((field, index) => {
      if (!field.label?.trim()) {
        errors.push(`Field ${index + 1} is missing a label`);
      }

      if (['select', 'radio', 'checkbox'].includes(field.type)) {
        if (!field.options || field.options.length === 0) {
          errors.push(`${field.label || `Field ${index + 1}`} (${field.type}) needs options`);
        } else if (field.options.some(opt => !opt.trim())) {
          errors.push(`${field.label || `Field ${index + 1}`} has empty options`);
        }
      }

      if (field.isDerived) {
        if (!field.parentFields || field.parentFields.length === 0) {
          errors.push(`Derived field "${field.label}" needs parent fields`);
        }
        if (!field.derivationLogic?.trim()) {
          errors.push(`Derived field "${field.label}" needs derivation logic`);
        }
      }

      if (field.validations) {
        field.validations.forEach(validation => {
          if ((validation.type === 'minLength' || validation.type === 'maxLength') && 
              (!validation.value || isNaN(Number(validation.value)))) {
            errors.push(`Field "${field.label}" has invalid ${validation.type} value`);
          }
        });
      }
    });

    setCreationErrors(errors);
    setCanSave(errors.length === 0);
  }, [fields, formName]);

  const handleAddField = (type: FieldType) => {
    const newField = {
      type,
      label: '',
      required: false,
      id: `field-${Date.now()}`,
      ...(type === 'select' || type === 'radio' || type === 'checkbox' ? { options: [] } : {})
    };
    dispatch(addField(newField));
    dispatch(setCurrentField(newField.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = fields.findIndex(field => field.id === active.id);
      const newIndex = fields.findIndex(field => field.id === over.id);
      dispatch(reorderFields({ startIndex: oldIndex, endIndex: newIndex }));
    }
  };

  const handleSaveForm = () => {
    if (canSave) {
      dispatch(saveForm({ name: formName, fields }));
      setFormName('');
      setCreationErrors([]);
      setSaveDialogOpen(false);
      navigate('/myforms');
    }
  };

  return (
    <Box sx={{ 
      p: 3,
      backgroundColor: '#f8fafc',
      minHeight: '100vh'
    }}>
      <Box sx={{
        maxWidth: 1400,
        mx: 'auto',
        bgcolor: 'background.paper',
        borderRadius: 3,
        boxShadow: '0px 2px 10px rgba(0, 0, 0, 0.05)',
        p: 4,
        overflow: 'hidden'
      }}>
        <Box sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 3,
          pb: 2,
          borderBottom: '1px solid',
          borderColor: 'divider'
        }}>
          <Typography variant="h4" sx={{ 
            fontWeight: 700,
            color: 'primary.main',
            display: 'flex',
            alignItems: 'center',
            gap: 1.5
          }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14z"/>
              <path d="M7 12h2v5H7zm4-7h2v12h-2zm4 4h2v8h-2z"/>
            </svg>
            Form Builder
          </Typography>
          <Button
            variant="contained"
            color="primary"
            startIcon={<SaveIcon />}
            disabled={fields.length === 0}
            onClick={() => setSaveDialogOpen(true)}
            sx={{
              borderRadius: 2,
              px: 3,
              py: 1,
              textTransform: 'none',
              fontWeight: 600,
              boxShadow: 'none',
              '&:hover': {
                boxShadow: 'none'
              }
            }}
          >
            Save Form
          </Button>
        </Box>
        
        {creationErrors.length > 0 && (
          <Alert severity="error" sx={{ 
            mb: 3,
            borderRadius: 2,
            borderLeft: '4px solid',
            borderColor: 'error.main'
          }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
              <WarningIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
              Form configuration issues
            </Typography>
            <List dense sx={{ listStyleType: 'disc', pl: 2.5 }}>
              {creationErrors.map((error, index) => (
                <ListItem key={index} sx={{ 
                  display: 'list-item',
                  py: 0.5,
                  pl: 1,
                  '&::marker': {
                    color: 'error.main'
                  }
                }}>
                  <ListItemText primary={error} />
                </ListItem>
              ))}
            </List>
          </Alert>
        )}
        
        <Box sx={{ 
          display: 'flex', 
          gap: 4,
          flexDirection: { xs: 'column', lg: 'row' }
        }}>
          {/* Fields Panel */}
          <Box sx={{ 
            width: { lg: '40%' },
            flexShrink: 0
          }}>
            <Paper elevation={1} sx={{ 
              p: 3,
              borderRadius: 3,
              mb: 3
            }}>
              <Typography variant="h6" sx={{ 
                mb: 2,
                fontWeight: 600,
                color: 'text.primary',
                display: 'flex',
                alignItems: 'center',
                gap: 1
              }}>
                <AddIcon color="primary" />
                Add New Field
              </Typography>
              
              <Box sx={{ 
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
                gap: 1.5,
                mb: 3
              }}>
                {fieldTypes.map((type) => (
                  <Tooltip key={type.value} title={type.label} arrow>
                    <Button
                      variant="outlined"
                      onClick={() => handleAddField(type.value)}
                      sx={{
                        height: 80,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 1,
                        borderRadius: 2,
                        '&:hover': {
                          bgcolor: 'primary.light',
                          borderColor: 'primary.main',
                          color: 'primary.dark'
                        }
                      }}
                    >
                      <Box sx={{ 
                        fontSize: 20,
                        fontWeight: 700
                      }}>
                        {type.icon}
                      </Box>
                      <Typography variant="caption" sx={{ 
                        textTransform: 'none',
                        fontWeight: 500
                      }}>
                        {type.label}
                      </Typography>
                    </Button>
                  </Tooltip>
                ))}
              </Box>
            </Paper>
            
            <Paper elevation={1} sx={{ 
              p: 3,
              borderRadius: 3
            }}>
              <Typography variant="h6" sx={{ 
                mb: 2,
                fontWeight: 600,
                color: 'text.primary',
                display: 'flex',
                alignItems: 'center',
                gap: 1
              }}>
                <EditIcon color="primary" />
                Form Fields
              </Typography>
              
              <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={fields.map(f => f.id)} strategy={verticalListSortingStrategy}>
                  <Box sx={{ 
                    minHeight: 300,
                    maxHeight: 500,
                    overflowY: 'auto',
                    pr: 1,
                    '&::-webkit-scrollbar': {
                      width: 6
                    },
                    '&::-webkit-scrollbar-thumb': {
                      bgcolor: 'grey.300',
                      borderRadius: 3
                    }
                  }}>
                    {fields.length === 0 ? (
                      <Box sx={{ 
                        height: 300,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        textAlign: 'center',
                        color: 'text.secondary'
                      }}>
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M19 5v14H5V5h14m0-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z"/>
                          <path d="M12 10c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/>
                        </svg>
                        <Typography variant="body1" sx={{ mt: 2 }}>
                          No fields added yet
                        </Typography>
                        <Typography variant="body2" sx={{ mt: 1 }}>
                          Click above to add your first field
                        </Typography>
                      </Box>
                    ) : (
                      fields.map((field) => (
                        <SortableItem 
                          key={field.id} 
                          id={field.id}
                          onSelect={() => dispatch(setCurrentField(field.id))}
                          onDelete={() => dispatch(removeField(field.id))}
                        >
                          <Box sx={{ 
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1.5
                          }}>
                            <Chip
                              label={field.type}
                              size="small"
                              sx={{ 
                                textTransform: 'uppercase',
                                fontWeight: 600,
                                fontSize: '0.65rem',
                                bgcolor: 'primary.light',
                                color: 'primary.dark'
                              }}
                            />
                            <Typography variant="body2" sx={{ 
                              fontWeight: 500,
                              color: field.label ? 'text.primary' : 'text.secondary'
                            }}>
                              {field.label || `Unnamed ${field.type} field`}
                            </Typography>
                            {field.required && (
                              <Chip
                                label="Required"
                                size="small"
                                color="error"
                                sx={{ 
                                  ml: 'auto',
                                  fontSize: '0.6rem',
                                  height: 20
                                }}
                              />
                            )}
                          </Box>
                        </SortableItem>
                      ))
                    )}
                  </Box>
                </SortableContext>
              </DndContext>
            </Paper>
          </Box>
          
          {/* Field Configurator */}
          <Box sx={{ 
            flexGrow: 1,
            minWidth: 0
          }}>
            <FieldConfigurator />
          </Box>
        </Box>
      </Box>
      
      <Dialog 
        open={saveDialogOpen} 
        onClose={() => {
          setSaveDialogOpen(false);
          setCreationErrors([]);
        }}
        PaperProps={{
          sx: {
            borderRadius: 3,
            width: '100%',
            maxWidth: 500
          }
        }}
      >
        <DialogTitle sx={{ 
          fontWeight: 600,
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
          py: 2
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <SaveIcon />
            Save Form
          </Box>
        </DialogTitle>
        <DialogContent sx={{ py: 3 }}>
          <TextField
            autoFocus
            margin="dense"
            label="Form Name"
            fullWidth
            value={formName}
            onChange={(e) => setFormName(e.target.value)}
            error={!formName.trim()}
            helperText={!formName.trim() ? "Form name is required" : ""}
            sx={{ mb: 2 }}
            InputProps={{
              sx: {
                borderRadius: 2
              }
            }}
          />
          {fields.length > 0 && (
            <Box sx={{ 
              bgcolor: 'grey.50',
              borderRadius: 2,
              p: 2,
              mt: 2
            }}>
              <Typography variant="subtitle2" sx={{ 
                fontWeight: 600,
                mb: 1,
                display: 'flex',
                alignItems: 'center',
                gap: 1
              }}>
                <CheckCircleIcon color="success" fontSize="small" />
                Form Summary
              </Typography>
              <Box sx={{ 
                display: 'flex',
                flexWrap: 'wrap',
                gap: 1
              }}>
                <Chip 
                  label={`${fields.length} field${fields.length !== 1 ? 's' : ''}`}
                  size="small"
                  color="info"
                />
                <Chip 
                  label={`${fields.filter(f => f.required).length} required`}
                  size="small"
                  color="error"
                />
                <Chip 
                  label={`${fields.filter(f => f.isDerived).length} derived`}
                  size="small"
                  color="warning"
                />
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ 
          px: 3,
          py: 2,
          borderTop: '1px solid',
          borderColor: 'divider'
        }}>
          <Button 
            onClick={() => {
              setSaveDialogOpen(false);
              setCreationErrors([]);
            }}
            sx={{
              borderRadius: 2,
              px: 3,
              textTransform: 'none',
              fontWeight: 500
            }}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleSaveForm} 
            disabled={!canSave}
            variant="contained"
            color="primary"
            startIcon={<SaveIcon />}
            sx={{
              borderRadius: 2,
              px: 3,
              textTransform: 'none',
              fontWeight: 600,
              boxShadow: 'none',
              '&:hover': {
                boxShadow: 'none'
              }
            }}
          >
            Save Form
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

const FieldConfigurator = () => {
  const dispatch = useDispatch();
  const { fields, currentFieldId } = useSelector((state: RootState) => state.formBuilder);
  const currentField = fields.find(f => f.id === currentFieldId);
  
  if (!currentField) {
    return (
      <Paper elevation={1} sx={{ 
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        p: 4,
        borderRadius: 3,
        bgcolor: 'grey.50'
      }}>
        <svg width="64" height="64" viewBox="0 0 24 24" fill="currentColor">
          <path d="M19 5v14H5V5h14m0-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z"/>
          <path d="M12 7c1.1 0 2 .9 2 2s-.9 2-2 2-2-.9-2-2 .9-2 2-2zm0 2c-.55 0-1 .45-1 1s.45 1 1 1 1-.45 1-1-.45-1-1-1zm0 6c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0-2c-.55 0-1 .45-1 1s.45 1 1 1 1-.45 1-1-.45-1-1-1z"/>
        </svg>
        <Typography variant="h6" sx={{ mt: 2, fontWeight: 600 }}>
          No Field Selected
        </Typography>
        <Typography variant="body1" sx={{ mt: 1, color: 'text.secondary' }}>
          Select a field from the left panel to configure
        </Typography>
      </Paper>
    );
  }

  const handleFieldUpdate = (updates: Partial<FormField>) => {
    dispatch(updateField({ id: currentField.id, updates }));
  };

  return (
    <Paper elevation={1} sx={{ 
      height: '100%',
      p: 3,
      borderRadius: 3,
      display: 'flex',
      flexDirection: 'column'
    }}>
      <Box sx={{ 
        mb: 3,
        pb: 2,
        borderBottom: '1px solid',
        borderColor: 'divider',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <Typography variant="h6" sx={{ 
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          gap: 1
        }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
            <path d="M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z"/>
          </svg>
          Field Configuration
        </Typography>
        <Chip
          label={currentField.type}
          size="medium"
          sx={{ 
            textTransform: 'uppercase',
            fontWeight: 700,
            fontSize: '0.75rem',
            bgcolor: 'primary.light',
            color: 'primary.dark'
          }}
        />
      </Box>
      
      <Box sx={{ 
        flexGrow: 1,
        overflowY: 'auto',
        pr: 1,
        '&::-webkit-scrollbar': {
          width: 6
        },
        '&::-webkit-scrollbar-thumb': {
          bgcolor: 'grey.300',
          borderRadius: 3
        }
      }}>
        <TextField
          label="Field Label"
          value={currentField.label || ''}
          onChange={(e) => handleFieldUpdate({ label: e.target.value })}
          fullWidth
          sx={{ mb: 3 }}
          error={!currentField.label?.trim()}
          helperText={!currentField.label?.trim() ? "Field label is required" : ""}
          InputProps={{
            sx: {
              borderRadius: 2
            }
          }}
        />
        
        <FormControlLabel
          control={
            <Switch
              checked={currentField.required || false}
              onChange={(e) => handleFieldUpdate({ required: e.target.checked })}
              color="primary"
            />
          }
          label={
            <Typography variant="body1" sx={{ fontWeight: 500 }}>
              Required Field
            </Typography>
          }
          sx={{ 
            mb: 3,
            '& .MuiFormControlLabel-label': {
              ml: 1
            }
          }}
        />
        
        {['select', 'radio', 'checkbox'].includes(currentField.type) && (
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle1" sx={{ 
              fontWeight: 600,
              mb: 1.5,
              display: 'flex',
              alignItems: 'center',
              gap: 1
            }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 7c1.1 0 2 .9 2 2s-.9 2-2 2-2-.9-2-2 .9-2 2-2zm0 2c-.55 0-1 .45-1 1s.45 1 1 1 1-.45 1-1-.45-1-1-1zm0 6c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0-2c-.55 0-1 .45-1 1s.45 1 1 1 1-.45 1-1-.45-1-1-1z"/>
              </svg>
              Options
            </Typography>
            <TextField
              value={currentField.options?.join(', ') || ''}
              onChange={(e) => {
                const options = e.target.value.split(',').map(opt => opt.trim()).filter(opt => opt !== '');
                handleFieldUpdate({ options });
              }}
              fullWidth
              placeholder="Option 1, Option 2, Option 3"
              error={!currentField.options || currentField.options.length === 0}
              helperText={
                !currentField.options || currentField.options.length === 0 
                  ? "At least one option is required" 
                  : ""
              }
              InputProps={{
                sx: {
                  borderRadius: 2
                }
              }}
            />
            {currentField.options && currentField.options.length > 0 && (
              <Box sx={{ 
                mt: 1.5,
                display: 'flex',
                flexWrap: 'wrap',
                gap: 1
              }}>
                {currentField.options.map((option, index) => (
                  <Chip
                    key={index}
                    label={option}
                    size="small"
                    sx={{
                      borderRadius: 1
                    }}
                  />
                ))}
              </Box>
            )}
          </Box>
        )}
        
        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle1" sx={{ 
            fontWeight: 600,
            mb: 1.5,
            display: 'flex',
            alignItems: 'center',
            gap: 1
          }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/>
              <path d="M12 7c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z"/>
            </svg>
            Validations
          </Typography>
          <Box sx={{ 
            display: 'flex',
            flexWrap: 'wrap',
            gap: 1,
            mb: 2
          }}>
            {validationTypes.map((valType) => {
              const existingValidation = currentField.validations?.find(v => v.type === valType.value);
              return (
                <Chip
                  key={valType.value}
                  label={valType.label}
                  clickable
                  color={existingValidation ? 'primary' : 'default'}
                  onClick={() => {
                    const newValidations = existingValidation
                      ? currentField.validations?.filter(v => v.type !== valType.value)
                      : [...(currentField.validations || []), createValidation(valType.value)];
                    handleFieldUpdate({ validations: newValidations });
                  }}
                  sx={{
                    borderRadius: 1,
                    fontWeight: existingValidation ? 600 : 400
                  }}
                />
              );
            })}
          </Box>
          
          {currentField.validations?.map((validation, index) => (
            <Paper key={index} elevation={0} sx={{ 
              mt: 1.5,
              p: 2,
              bgcolor: 'grey.50',
              borderRadius: 2,
              borderLeft: '3px solid',
              borderColor: 'primary.main'
            }}>
              <Box sx={{ 
                display: 'flex',
                alignItems: 'center',
                gap: 2,
                mb: 1
              }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {validation.type}
                  {validation.value && `: ${validation.value}`}
                </Typography>
              </Box>
              <TextField
                size="small"
                value={validation.message}
                onChange={(e) => {
                  const newValidations = currentField.validations?.map(v => 
                    v.type === validation.type && v.value === validation.value
                      ? { ...v, message: e.target.value }
                      : v
                  );
                  handleFieldUpdate({ validations: newValidations });
                }}
                fullWidth
                sx={{
                  '& .MuiInputBase-root': {
                    borderRadius: 1,
                    bgcolor: 'background.paper'
                  }
                }}
              />
            </Paper>
          ))}
        </Box>
        
        <Divider sx={{ my: 3 }} />
        
        <FormControlLabel
          control={
            <Switch
              checked={currentField.isDerived || false}
              onChange={(e) => handleFieldUpdate({ isDerived: e.target.checked })}
              color="primary"
            />
          }
          label={
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              Derived Field
            </Typography>
          }
          sx={{ 
            mb: 2,
            '& .MuiFormControlLabel-label': {
              ml: 1
            }
          }}
        />
        
        {currentField.isDerived && (
          <Box sx={{ 
            mt: 2,
            p: 2,
            bgcolor: 'grey.50',
            borderRadius: 2
          }}>
            <Typography variant="body1" sx={{ 
              fontWeight: 600,
              mb: 2,
              display: 'flex',
              alignItems: 'center',
              gap: 1
            }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/>
              </svg>
              Derived Field Settings
            </Typography>
            
            <Box sx={{ mb: 3 }}>
              <Typography variant="body2" sx={{ 
                fontWeight: 500,
                mb: 1,
                color: 'text.secondary'
              }}>
                Parent Fields
              </Typography>
              <Select
                multiple
                value={currentField.parentFields || []}
                onChange={(e) => {
                  const value = e.target.value as string[];
                  handleFieldUpdate({ parentFields: value });
                }}
                fullWidth
                sx={{ 
                  mt: 1,
                  '& .MuiSelect-select': {
                    py: 1.5,
                    borderRadius: 1
                  }
                }}
                error={!currentField.parentFields || currentField.parentFields.length === 0}
                renderValue={(selected) => (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {selected.map((value) => {
                      const field = fields.find(f => f.id === value);
                      return (
                        <Chip 
                          key={value}
                          label={field?.label || `Unnamed ${field?.type} field`}
                          size="small"
                          sx={{
                            borderRadius: 1
                          }}
                        />
                      );
                    })}
                  </Box>
                )}
              >
                {fields
                  .filter(f => f.id !== currentField.id)
                  .map(field => (
                    <MenuItem key={field.id} value={field.id}>
                      <CheckCircleIcon 
                        color="primary" 
                        sx={{ 
                          mr: 1,
                          opacity: currentField.parentFields?.includes(field.id) ? 1 : 0
                        }} 
                      />
                      {field.label || `Unnamed ${field.type} field`}
                    </MenuItem>
                  ))}
              </Select>
              {(!currentField.parentFields || currentField.parentFields.length === 0) && (
                <Typography variant="caption" color="error" sx={{ mt: 1 }}>
                  At least one parent field is required
                </Typography>
              )}
            </Box>
            
            <Box>
              <Typography variant="body2" sx={{ 
                fontWeight: 500,
                mb: 1,
                color: 'text.secondary'
              }}>
                Derivation Logic
              </Typography>
              <TextField
                label="JavaScript expression"
                value={currentField.derivationLogic || ''}
                onChange={(e) => handleFieldUpdate({ derivationLogic: e.target.value })}
                fullWidth
                multiline
                rows={3}
                placeholder="e.g., parentField1 + ' ' + parentField2"
                helperText="Reference parent fields by their IDs in JavaScript syntax"
                error={!currentField.derivationLogic?.trim()}
                sx={{
                  '& .MuiInputBase-root': {
                    borderRadius: 1
                  }
                }}
              />
              {!currentField.derivationLogic?.trim() && (
                <Typography variant="caption" color="error" sx={{ mt: 1 }}>
                  Derivation logic is required
                </Typography>
              )}
            </Box>
          </Box>
        )}
      </Box>
    </Paper>
  );
};

export default FormBuilderPage;