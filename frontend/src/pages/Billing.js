import React from 'react';
import { Container, Typography, Box } from '@mui/material';

const Billing = () => {
  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ textAlign: 'center', py: 8 }}>
        <Typography variant="h4" gutterBottom>
          Billing & Invoices
        </Typography>
        <Typography variant="body1" color="text.secondary">
          View your billing history and manage payments.
        </Typography>
      </Box>
    </Container>
  );
};

export default Billing;
