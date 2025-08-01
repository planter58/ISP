import React from 'react';
import { Container, Typography, Box } from '@mui/material';

const Usage = () => {
  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ textAlign: 'center', py: 8 }}>
        <Typography variant="h4" gutterBottom>
          Usage Statistics
        </Typography>
        <Typography variant="body1" color="text.secondary">
          View your internet usage history and statistics.
        </Typography>
      </Box>
    </Container>
  );
};

export default Usage;
