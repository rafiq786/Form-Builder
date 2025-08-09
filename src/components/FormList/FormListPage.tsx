import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Box, 
  Button, 
  Typography, 
  List, 
  ListItem, 
  ListItemText, 
  Divider, 
  IconButton,
  Paper,
  Chip,
  Avatar,
  Stack,
  Skeleton
} from '@mui/material';
import { 
  Delete as DeleteIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Visibility as VisibilityIcon,
  Description as DescriptionIcon,
  Event as EventIcon
} from '@mui/icons-material';
import { loadFormsFromLocalStorage } from '../../features/formManagement/formManagementSlice';
import { FormSchema } from '../../types/form';

const FormListPage = () => {
  const [savedForms, setSavedForms] = useState<FormSchema[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const forms = loadFormsFromLocalStorage();
    setSavedForms(forms);
    setLoading(false);
  }, []);

  const handleDelete = (formId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updatedForms = savedForms.filter(form => form.id !== formId);
    localStorage.setItem('savedForms', JSON.stringify(updatedForms));
    setSavedForms(updatedForms);
  };

  const handlePreview = (formId: string) => navigate(`/preview/${formId}`);
  const handleEdit = (formId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigate(`/builder/${formId}`);
  };

  return (
    <Box sx={{ 
      p: { xs: 2, md: 4 },
      backgroundColor: '#f8fafc',
      minHeight: '100vh'
    }}>
      <Box sx={{
        maxWidth: 1200,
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
          <Typography variant="h4" sx={{ 
            fontWeight: 700,
            color: 'primary.main',
            display: 'flex',
            alignItems: 'center',
            gap: 1.5
          }}>
            <DescriptionIcon fontSize="large" />
            My Forms
          </Typography>
          <Button 
            variant="contained" 
            color="primary"
            startIcon={<AddIcon />}
            onClick={() => navigate('/create')}
            sx={{
              borderRadius: 2,
              px: 4,
              py: 1.5,
              textTransform: 'none',
              fontWeight: 600,
              boxShadow: 'none',
              '&:hover': {
                boxShadow: 'none'
              }
            }}
          >
            Create New
          </Button>
        </Box>
        
        {loading ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {[...Array(3)].map((_, index) => (
              <Skeleton 
                key={index} 
                variant="rectangular" 
                height={80} 
                sx={{ borderRadius: 2 }} 
              />
            ))}
          </Box>
        ) : savedForms.length > 0 ? (
          <Paper elevation={0} sx={{ 
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 2,
            overflow: 'hidden'
          }}>
            <List sx={{ p: 0 }}>
              {savedForms.map((form, index) => (
                <React.Fragment key={form.id}>
                  <ListItem 
                    sx={{ 
                      p: { xs: 2, md: 3 },
                      cursor: 'pointer',
                      '&:hover': { 
                        bgcolor: 'action.hover',
                        '& .actions': {
                          opacity: 1
                        }
                      },
                      transition: 'all 0.2s ease'
                    }}
                    onClick={() => handlePreview(form.id)}
                  >
                    <Avatar sx={{ 
                      mr: 2,
                      bgcolor: 'primary.light',
                      color: 'primary.dark'
                    }}>
                      <DescriptionIcon />
                    </Avatar>
                    
                    <ListItemText
                      primary={
                        <Typography variant="h6" sx={{ fontWeight: 600 }}>
                          {form.name}
                        </Typography>
                      }
                      secondary={
                        <Stack direction="row" spacing={2} sx={{ mt: 0.5 }}>
                          <Chip 
                            icon={<EventIcon fontSize="small" />}
                            label={new Date(form.createdAt).toLocaleDateString()}
                            size="small"
                            variant="outlined"
                          />
                          <Chip 
                            label={`${form.fields?.length || 0} fields`}
                            size="small"
                            variant="outlined"
                            color="info"
                          />
                        </Stack>
                      }
                      sx={{ mr: 2 }}
                    />
                    
                    <Box className="actions" sx={{ 
                      display: 'flex',
                      gap: 1,
                      opacity: { xs: 1, md: 0 },
                      transition: 'opacity 0.2s ease'
                    }}>
                      <IconButton
                        color="primary"
                        onClick={(e) => handleEdit(form.id, e)}
                        sx={{
                          bgcolor: 'primary.light',
                          '&:hover': {
                            bgcolor: 'primary.main',
                            color: 'primary.contrastText'
                          }
                        }}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        color="error"
                        onClick={(e) => handleDelete(form.id, e)}
                        sx={{
                          bgcolor: 'error.light',
                          '&:hover': {
                            bgcolor: 'error.main',
                            color: 'error.contrastText'
                          }
                        }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  </ListItem>
                  {index < savedForms.length - 1 && (
                    <Divider 
                      component="li" 
                      sx={{ 
                        mx: { xs: 2, md: 3 },
                        borderColor: 'divider'
                      }} 
                    />
                  )}
                </React.Fragment>
              ))}
            </List>
          </Paper>
        ) : (
          <Paper elevation={0} sx={{ 
            p: 4,
            textAlign: 'center',
            bgcolor: 'grey.50',
            borderRadius: 2
          }}>
            <DescriptionIcon color="disabled" sx={{ fontSize: 64, mb: 2 }} />
            <Typography variant="h5" sx={{ mb: 1, fontWeight: 600 }}>
              No Forms Found
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
              You haven't created any forms yet. Get started by creating your first form.
            </Typography>
            <Button
              variant="contained"
              color="primary"
              startIcon={<AddIcon />}
              onClick={() => navigate('/create')}
              sx={{
                borderRadius: 2,
                px: 4,
                textTransform: 'none',
                fontWeight: 600
              }}
            >
              Create First Form
            </Button>
          </Paper>
        )}
      </Box>
    </Box>
  );
};

export default FormListPage;