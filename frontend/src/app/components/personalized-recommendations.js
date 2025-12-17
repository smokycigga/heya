'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../lib/auth';
import { getApiUrl } from '../../lib/config';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Chip,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Alert,
  Button,
  LinearProgress,
  Avatar,
  Divider,
  Paper,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  Lightbulb,
  TrendingUp,
  GpsFixed,
  Schedule,
  Psychology,
  AutoAwesome,
  School,
  Speed,
  CheckCircle,
  Warning,
  Star,
  Refresh,
  PlayArrow,
  MenuBook,
  Timer
} from '@mui/icons-material';

export default function PersonalizedRecommendations({ userId: propUserId }) {
  const { userId: authUserId } = useAuth();
  const userId = propUserId || authUserId;

  const [recommendations, setRecommendations] = useState(null);
  const [userAnalytics, setUserAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (userId) {
      loadRecommendations();
    }
  }, [userId]);

  const loadRecommendations = async () => {
    try {
      setLoading(true);

      // Load user analytics for recommendations
      const analyticsResponse = await fetch(`${getApiUrl()}/api/ai/user-analytics/${userId}`);
      if (analyticsResponse.ok) {
        const analyticsData = await analyticsResponse.json();
        if (analyticsData.success) {
          setUserAnalytics(analyticsData);
          generateRecommendations(analyticsData);
        }
      }

    } catch (error) {
      console.error('Error loading recommendations:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateRecommendations = (analytics) => {
    const { profile, analytics: analyticsData } = analytics;
    const recommendations = [];

    // Study Schedule Recommendations
    if (analyticsData?.patterns?.peak_performance_time?.peak_hour) {
      recommendations.push({
        type: 'schedule',
        priority: 'high',
        title: 'Optimize Your Study Schedule',
        description: `You perform best around ${analyticsData.patterns.peak_performance_time.peak_hour}:00. Schedule important study sessions during this time.`,
        action: 'Schedule Study Time',
        icon: <Schedule color="primary" />,
        color: 'primary'
      });
    }

    // Difficulty Adjustment Recommendations
    if (profile.average_accuracy > 0.85) {
      recommendations.push({
        type: 'difficulty',
        priority: 'medium',
        title: 'Ready for Advanced Challenges',
        description: `Your ${(profile.average_accuracy * 100).toFixed(1)}% accuracy suggests you're ready for harder questions.`,
        action: 'Try Advanced Tests',
        icon: <TrendingUp color="success" />,
        color: 'success'
      });
    } else if (profile.average_accuracy < 0.6) {
      recommendations.push({
        type: 'difficulty',
        priority: 'high',
        title: 'Focus on Fundamentals',
        description: 'Consider reviewing basic concepts before attempting harder questions.',
        action: 'Practice Basics',
        icon: <School color="warning" />,
        color: 'warning'
      });
    }

    // Weak Areas Focus
    if (profile.weak_areas && profile.weak_areas.length > 0) {
      recommendations.push({
        type: 'focus',
        priority: 'high',
        title: 'Target Your Weak Areas',
        description: `Focus on: ${profile.weak_areas.slice(0, 3).join(', ')}`,
        action: 'Generate Focused Test',
        icon: <GpsFixed color="error" />,
        color: 'error',
        topics: profile.weak_areas.slice(0, 3)
      });
    }

    // Learning Velocity Recommendations
    if (analyticsData?.patterns?.learning_velocity) {
      const avgVelocity = Object.values(analyticsData.patterns.learning_velocity).reduce((a, b) => a + b, 0) / Object.values(analyticsData.patterns.learning_velocity).length;

      if (avgVelocity > 0.1) {
        recommendations.push({
          type: 'pace',
          priority: 'medium',
          title: 'Accelerate Your Learning',
          description: 'You\'re learning quickly! Consider increasing question difficulty or quantity.',
          action: 'Increase Challenge',
          icon: <Speed color="info" />,
          color: 'info'
        });
      }
    }

    // Consistency Recommendations
    if (analytics.performance_summary.improvement_trend === 'declining') {
      recommendations.push({
        type: 'consistency',
        priority: 'high',
        title: 'Performance Declining',
        description: 'Your recent performance shows a decline. Consider reviewing fundamentals.',
        action: 'Review Basics',
        icon: <Warning color="warning" />,
        color: 'warning'
      });
    } else if (analytics.performance_summary.improvement_trend === 'improving') {
      recommendations.push({
        type: 'motivation',
        priority: 'low',
        title: 'Great Progress!',
        description: 'Keep up the excellent work. Your performance is consistently improving.',
        action: 'Continue Current Approach',
        icon: <Star color="success" />,
        color: 'success'
      });
    }

    // AI Insights Recommendations
    if (analyticsData?.insights) {
      analyticsData.insights.forEach((insight, index) => {
        recommendations.push({
          type: 'ai_insight',
          priority: 'medium',
          title: 'AI Insight',
          description: insight,
          action: 'Apply Suggestion',
          icon: <Psychology color="secondary" />,
          color: 'secondary'
        });
      });
    }

    setRecommendations(recommendations);
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return '#f44336';
      case 'medium': return '#ff9800';
      case 'low': return '#4caf50';
      default: return '#2196f3';
    }
  };

  const handleRecommendationAction = (recommendation) => {
    switch (recommendation.type) {
      case 'focus':
        // Navigate to test generator with specific topics
        const topics = recommendation.topics || [];
        localStorage.setItem('recommendedTopics', JSON.stringify(topics));
        window.location.href = '/mockTests';
        break;
      case 'difficulty':
        // Navigate to test generator with recommended difficulty
        localStorage.setItem('recommendedDifficulty', recommendation.color === 'success' ? 'hard' : 'easy');
        window.location.href = '/mockTests';
        break;
      case 'schedule':
        // Could integrate with calendar or study planner
        alert('Study schedule optimization coming soon!');
        break;
      default:
        window.location.href = '/mockTests';
    }
  };

  if (loading) {
    return (
      <Card sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <AutoAwesome sx={{ mr: 1 }} />
          <Typography variant="h6">Loading AI Recommendations...</Typography>
        </Box>
        <LinearProgress />
      </Card>
    );
  }

  if (!recommendations || recommendations.length === 0) {
    return (
      <Card sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <AutoAwesome sx={{ mr: 1 }} />
            <Typography variant="h6">AI Recommendations</Typography>
          </Box>
          <IconButton onClick={loadRecommendations}>
            <Refresh />
          </IconButton>
        </Box>
        <Alert severity="info" sx={{ mt: 2 }}>
          Take a few tests to get personalized AI recommendations!
        </Alert>
      </Card>
    );
  }

  // Sort recommendations by priority
  const sortedRecommendations = recommendations.sort((a, b) => {
    const priorityOrder = { high: 3, medium: 2, low: 1 };
    return priorityOrder[b.priority] - priorityOrder[a.priority];
  });

  return (
    <Card sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <AutoAwesome sx={{ mr: 1, color: 'primary.main' }} />
          <Typography variant="h6" fontWeight="bold">
            🧠 AI Personalized Recommendations
          </Typography>
        </Box>
        <Tooltip title="Refresh Recommendations">
          <IconButton onClick={loadRecommendations} size="small">
            <Refresh />
          </IconButton>
        </Tooltip>
      </Box>

      <Box sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' },
        gap: 3
      }}>
        {sortedRecommendations.map((recommendation, index) => {
          // Feature the first high-priority item by making it span 2 columns on large screens if we have enough items
          const isFeatured = index === 0 && recommendation.priority === 'high';

          return (
            <Paper
              key={index}
              elevation={0}
              sx={{
                p: 3,
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                borderRadius: 4,
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: 'background.paper',
                gridColumn: { lg: isFeatured ? 'span 2' : 'span 1' },
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: '0 12px 24px -10px rgba(0, 0, 0, 0.1)',
                  borderColor: `${getPriorityColor(recommendation.priority)}`
                },
                position: 'relative',
                overflow: 'hidden'
              }}
            >
              <Box
                sx={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '4px',
                  bgcolor: getPriorityColor(recommendation.priority)
                }}
              />

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                <Avatar
                  sx={{
                    bgcolor: `${recommendation.color}.50`,
                    color: `${recommendation.color}.main`,
                    width: 48,
                    height: 48,
                    borderRadius: 3
                  }}
                >
                  {recommendation.icon}
                </Avatar>
                <Chip
                  label={recommendation.priority}
                  size="small"
                  sx={{
                    bgcolor: `${getPriorityColor(recommendation.priority)}15`,
                    color: getPriorityColor(recommendation.priority),
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    fontSize: '0.7rem',
                    letterSpacing: '0.05em'
                  }}
                />
              </Box>

              <Typography variant="h6" fontWeight="bold" gutterBottom sx={{ lineHeight: 1.3 }}>
                {recommendation.title}
              </Typography>

              <Typography variant="body2" color="text.secondary" sx={{ mb: 3, flexGrow: 1, lineHeight: 1.6 }}>
                {recommendation.description}
              </Typography>

              <Button
                variant="outlined"
                color={recommendation.color}
                endIcon={<PlayArrow />}
                onClick={() => handleRecommendationAction(recommendation)}
                fullWidth
                sx={{
                  mt: 'auto',
                  borderRadius: 2,
                  textTransform: 'none',
                  fontWeight: 600,
                  borderWidth: '1.5px',
                  '&:hover': { borderWidth: '1.5px' }
                }}
              >
                {recommendation.action}
              </Button>
            </Paper>
          );
        })}
      </Box>
    </Card>
  );
}
