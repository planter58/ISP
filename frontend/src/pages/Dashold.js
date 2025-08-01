import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Button,
  LinearProgress,
  Chip,
  Alert,
} from '@mui/material';
import {
  Router,
  TrendingUp,
  Receipt,
  Assessment,
  Warning,
  CheckCircle,
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const Dashboard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    subscription: null,
    usage: null,
    recentInvoices: [],
    notifications: [],
  });

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch multiple dashboard data concurrently
      const [subscriptionRes, usageRes, invoicesRes] = await Promise.allSettled([
        api.get('/subscriptions/active'),
        api.get('/usage/current'),
        api.get(`/billing/invoices/user/${user.id}?limit=3`),
      ]);

      setData({
        subscription: subscriptionRes.status === 'fulfilled' ? subscriptionRes.value.data.subscription : null,
        usage: usageRes.status === 'fulfilled' ? usageRes.value.data : null,
        recentInvoices: invoicesRes.status === 'fulfilled' ? invoicesRes.value.data.invoices : [],
      });
    } catch (error) {
      console.error('Dashboard data fetch error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading dashboard..." />;
  }

  const { subscription, usage, recentInvoices } = data;
  const hasActiveSubscription = subscription && subscription.status === 'active';

  // Calculate usage percentage for data limit plans
  const usagePercentage = subscription?.data_limit && usage?.currentMonthUsage
    ? Math.min((usage.currentMonthUsage / subscription.data_limit) * 100, 100)
    : 0;

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      {/* Welcome Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Welcome back, {user?.firstName}!
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Here's an overview of your internet service
        </Typography>
      </Box>

      {/* Alert for no active subscription */}
      {!hasActiveSubscription && (
        <Alert 
          severity="warning" 
          sx={{ mb: 3 }}
          action={
            <Button color="inherit" size="small" href="/plans">
              View Plans
            </Button>
          }
        >
          You don't have an active subscription. Browse our plans to get started!
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Current Plan Card */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Router color="primary" sx={{ mr: 1 }} />
                <Typography variant="h6">Current Plan</Typography>
              </Box>
              
              {hasActiveSubscription ? (
                <>
                  <Typography variant="h4" color="primary" gutterBottom>
                    {subscription.plan_name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    {subscription.speed} Mbps • {subscription.data_limit ? `${subscription.data_limit} GB` : 'Unlimited'}
                  </Typography>
                  <Box sx={{ mt: 2 }}>
                    <Chip 
                      label={subscription.status.toUpperCase()} 
                      color={subscription.status === 'active' ? 'success' : 'default'}
                      size="small"
                    />
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                      Expires: {new Date(subscription.end_date).toLocaleDateString()}
                    </Typography>
                  </Box>
                </>
              ) : (
                <Typography variant="body1" color="text.secondary">
                  No active subscription
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Data Usage Card */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <TrendingUp color="primary" sx={{ mr: 1 }} />
                <Typography variant="h6">Data Usage</Typography>
              </Box>
              
              {usage && hasActiveSubscription ? (
                <>
                  <Typography variant="h4" color="primary" gutterBottom>
                    {usage.currentMonthUsage?.toFixed(2) || 0} GB
                  </Typography>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    This month
                  </Typography>
                  
                  {subscription?.data_limit && (
                    <Box sx={{ mt: 2 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="body2">
                          of {subscription.data_limit} GB
                        </Typography>
                        <Typography variant="body2">
                          {usagePercentage.toFixed(0)}%
                        </Typography>
                      </Box>
                      <LinearProgress 
                        variant="determinate" 
                        value={usagePercentage}
                        color={usagePercentage > 90 ? 'error' : usagePercentage > 75 ? 'warning' : 'primary'}
                      />
                    </Box>
                  )}
                </>
              ) : (
                <Typography variant="body1" color="text.secondary">
                  No usage data available
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Recent Bills Card */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Receipt color="primary" sx={{ mr: 1 }} />
                <Typography variant="h6">Recent Bills</Typography>
              </Box>
              
              {recentInvoices.length > 0 ? (
                <Box>
                  {recentInvoices.map((invoice) => (
                    <Box 
                      key={invoice.id}
                      sx={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center',
                        py: 1,
                        borderBottom: '1px solid #eee'
                      }}
                    >
                      <Box>
                        <Typography variant="body2">
                          {invoice.invoice_number}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {new Date(invoice.created_at).toLocaleDateString()}
                        </Typography>
                      </Box>
                      <Box sx={{ textAlign: 'right' }}>
                        <Typography variant="body2" fontWeight="bold">
                          KES {parseFloat(invoice.total_amount).toFixed(2)}
                        </Typography>
                        <Chip 
                          label={invoice.status}
                          size="small"
                          color={invoice.status === 'paid' ? 'success' : 
                                invoice.status === 'overdue' ? 'error' : 'warning'}
                        />
                      </Box>
                    </Box>
                  ))}
                  <Button 
                    size="small" 
                    sx={{ mt: 2 }}
                    href="/billing"
                  >
                    View All Bills
                  </Button>
                </Box>
              ) : (
                <Typography variant="body1" color="text.secondary">
                  No recent bills
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Quick Actions Card */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Assessment color="primary" sx={{ mr: 1 }} />
                <Typography variant="h6">Quick Actions</Typography>
              </Box>
              
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Button 
                  variant="outlined" 
                  fullWidth 
                  href="/plans"
                  startIcon={<Router />}
                >
                  Browse Plans
                </Button>
                <Button 
                  variant="outlined" 
                  fullWidth 
                  href="/usage"
                  startIcon={<Assessment />}
                >
                  View Usage Details
                </Button>
                <Button 
                  variant="outlined" 
                  fullWidth 
                  href="/billing"
                  startIcon={<Receipt />}
                >
                  Billing History
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Service Status */}
      <Box sx={{ mt: 4 }}>
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
              <CheckCircle color="success" sx={{ mr: 1 }} />
              <Typography variant="h6">Service Status</Typography>
            </Box>
            
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Chip 
                label="All Systems Operational"
                color="success"
                icon={<CheckCircle />}
              />
              <Typography variant="body2" color="text.secondary">
                Last updated: {new Date().toLocaleString()}
              </Typography>
            </Box>
          </CardContent>
        </Card>
      </Box>
    </Container>
  );
};

export default Dashboard;
