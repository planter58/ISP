import React from 'react';
import { Container, Typography, Box } from '@mui/material';

const MySubscription = () => {
  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ textAlign: 'center', py: 8 }}>
        <Typography variant="h4" gutterBottom>
          My Subscription
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Manage your current internet subscription.
        </Typography>
      </Box>
    </Container>
  );
};

export default MySubscription;
