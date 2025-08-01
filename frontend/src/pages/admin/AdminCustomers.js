import React from 'react';
import { Container, Typography, Box } from '@mui/material';

const AdminCustomers = () => {
  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ textAlign: 'center', py: 8 }}>
        <Typography variant="h4" gutterBottom>
          Customer Management
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Manage customer accounts and subscriptions.
        </Typography>
      </Box>
    </Container>
  );
};

export default AdminCustomers;
