import React from 'react';
import { Container, Typography, Box } from '@mui/material';

const AdminReports = () => {
  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ textAlign: 'center', py: 8 }}>
        <Typography variant="h4" gutterBottom>
          Reports & Analytics
        </Typography>
        <Typography variant="body1" color="text.secondary">
          View business insights and analytics reports.
        </Typography>
      </Box>
    </Container>
  );
};

export default AdminReports;
