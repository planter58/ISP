import React from 'react';
import { Container, Typography, Box } from '@mui/material';

const AdminBilling = () => {
  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ textAlign: 'center', py: 8 }}>
        <Typography variant="h4" gutterBottom>
          Billing Management
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Generate invoices and manage billing cycles.
        </Typography>
      </Box>
    </Container>
  );
};

export default AdminBilling;
