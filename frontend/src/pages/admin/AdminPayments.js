import React from 'react';
import { Container, Typography, Box } from '@mui/material';

const AdminPayments = () => {
  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ textAlign: 'center', py: 8 }}>
        <Typography variant="h4" gutterBottom>
          Payment Management
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Track M-Pesa payments and payment history.
        </Typography>
      </Box>
    </Container>
  );
};

export default AdminPayments;
