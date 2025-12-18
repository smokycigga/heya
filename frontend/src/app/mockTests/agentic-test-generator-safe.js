'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../lib/auth';
import { API_BASE_URL } from '@/lib/config';
import {
  Box,
  Container,
  Card,
  CardContent,
  Typography,
  Button,
  CircularProgress,
  Alert,
  Grid,
  Paper
} from '@mui/material';
import {
  Psychology,
  PlayArrow
} from '@mui/icons-material';

export default function AgenticTestGeneratorSafe() {
  const { userId } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [testConfig, setTestConfig] = useState({
    subject: 'Physics',
    questionCount: 10,
    difficulty: 'medium'
  });

  useEffect(() => {
    // Simulate loading
    const timer = setTimeout(() => {
      setLoading(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  const generateTest = async () => {
    try {
      setLoading(true);

      const response = await fetch(`${API_BASE_URL}/api/ai/generate-test-questions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          user_id: userId || 'anonymous',
          subject: testConfig.subject,
          topics: ['General'],
          question_count: testConfig.questionCount,
          difficulty: testConfig.difficulty
        })
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          // Store test and navigate
          localStorage.setItem('currentTest', JSON.stringify({
            questions: result.questions,
            testId: result.test_id,
            timeLimit: 60,
            testType: testConfig.subject.toLowerCase(),
            isPersonalized: true
          }));

          alert(`Generated ${result.questions?.length || 0} questions successfully!`);
          window.location.href = '/takeTest';
        } else {
          throw new Error(result.error || 'Generation failed');
        }
      } else {
        throw new Error(`HTTP ${response.status}`);
      }

    } catch (error) {
      console.error('Generation error:', error);
      setError('Failed to generate test: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
        <CircularProgress size={60} />
        <Typography sx={{ ml: 2 }}>Loading AI Test Generator...</Typography>
      </Box>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Header */}
      <Paper sx={{ p: 3, mb: 3, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Psychology sx={{ fontSize: 40, mr: 2 }} />
          <Box>
            <Typography variant="h4" component="h1" fontWeight="bold">
              🧠 AI Test Generator (Safe Mode)
            </Typography>
            <Typography variant="subtitle1" sx={{ opacity: 0.9 }}>
              Simplified AI-powered question generation
            </Typography>
          </Box>
        </Box>
      </Paper>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Simple Configuration */}
      <Card sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Quick Test Configuration
        </Typography>

        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={4}>
            <Typography variant="body2" color="text.secondary">Subject</Typography>
            <Typography variant="h6">{testConfig.subject}</Typography>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Typography variant="body2" color="text.secondary">Questions</Typography>
            <Typography variant="h6">{testConfig.questionCount}</Typography>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Typography variant="body2" color="text.secondary">Difficulty</Typography>
            <Typography variant="h6" sx={{ textTransform: 'capitalize' }}>
              {testConfig.difficulty}
            </Typography>
          </Grid>
        </Grid>

        <Button
          variant="contained"
          size="large"
          startIcon={<PlayArrow />}
          onClick={generateTest}
          disabled={loading}
          fullWidth
        >
          {loading ? 'Generating...' : 'Generate AI Test'}
        </Button>
      </Card>

      {/* Instructions */}
      <Alert severity="info">
        <Typography variant="body2">
          <strong>Safe Mode:</strong> This is a simplified version of the AI test generator.
          It will generate {testConfig.questionCount} {testConfig.subject} questions using our AI system.
        </Typography>
      </Alert>
    </Container>
  );
}
