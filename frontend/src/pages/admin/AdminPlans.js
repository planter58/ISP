import React from 'react';
import { Container, Typography, Box } from '@mui/material';

const AdminPlans = () => {
  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ textAlign: 'center', py: 8 }}>
        <Typography variant="h4" gutterBottom>
          Plan Management
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Create and manage internet service plans.
        </Typography>
      </Box>
    </Container>
  );
};

export default AdminPlans;
