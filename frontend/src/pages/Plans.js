import React from 'react';
import { Container, Typography, Box } from '@mui/material';

const Plans = () => {
  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ textAlign: 'center', py: 8 }}>
        <Typography variant="h4" gutterBottom>
          Internet Plans
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Browse our available internet plans and packages.
        </Typography>
      </Box>
    </Container>
  );
};

export default Plans;
