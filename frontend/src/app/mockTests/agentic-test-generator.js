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
  Chip,
  LinearProgress,
  Alert,
  CircularProgress,
  Grid,
  Paper,
  Stepper,
  Step,
  StepLabel,
  StepContent,
  FormControl,
  FormLabel,
  RadioGroup,
  FormControlLabel,
  Radio,
  Switch,
  Slider,
  Divider,
  Avatar,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Tooltip,
  IconButton
} from '@mui/material';
import {
  Psychology,
  TrendingUp,
  School,
  AutoAwesome,
  Insights,
  Speed,
  Target,
  Lightbulb,
  Analytics,
  PlayArrow,
  Refresh,
  Info,
  CheckCircle,
  Warning,
  Star
} from '@mui/icons-material';

export default function AgenticTestGenerator() {
  const { userId } = useAuth();

  // State management
  const [activeStep, setActiveStep] = useState(0);
  const [error, setError] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [userAnalytics, setUserAnalytics] = useState(null);
  const [personalizationInsights, setPersonalizationInsights] = useState(null);
  const [testConfig, setTestConfig] = useState({
    subject: 'Chemistry',
    topics: [],
    questionCount: 10,
    difficulty: 'adaptive',
    usePersonalization: true
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedTest, setGeneratedTest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [availableSubjects, setAvailableSubjects] = useState([]);
  const [availableTopics, setAvailableTopics] = useState([]);

  const steps = [
    'AI Analysis',
    'Personalization',
    'Configuration',
    'Generation'
  ];

  useEffect(() => {
    if (userId) {
      loadUserData();
      loadKnowledgeBaseStats();
    }
  }, [userId]);

  const loadUserData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Load user analytics
      const analyticsResponse = await fetch(`${API_BASE_URL}/api/ai/user-analytics/${userId}`);
      if (analyticsResponse.ok) {
        const analyticsData = await analyticsResponse.json();
        if (analyticsData.success) {
          setUserAnalytics(analyticsData);
          setUserProfile(analyticsData.profile);
        }
      }

      // Load personalization insights
      const insightsResponse = await fetch(`${API_BASE_URL}/api/ai/personalization-insights`);
      if (insightsResponse.ok) {
        const insightsData = await insightsResponse.json();
        if (insightsData.success) {
          setPersonalizationInsights(insightsData);
        }
      }

    } catch (error) {
      console.error('Error loading user data:', error);
      setError('Failed to load user data. Using default settings.');
    } finally {
      setLoading(false);
    }
  };

  const loadKnowledgeBaseStats = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/ai/knowledge-base/stats`);
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          const subjects = Object.keys(data.stats.knowledge_base?.subjects || {});
          const topics = Object.keys(data.stats.knowledge_base?.topics || {});
          setAvailableSubjects(subjects);
          setAvailableTopics(topics);

          // Set default subject if available
          if (subjects.length > 0 && !testConfig.subject) {
            setTestConfig(prev => ({ ...prev, subject: subjects[0] }));
          }
        }
      }
    } catch (error) {
      console.error('Error loading knowledge base stats:', error);
    }
  };

  const generatePersonalizedTest = async () => {
    setIsGenerating(true);

    try {
      const requestData = {
        user_id: userId,
        subject: testConfig.subject,
        topics: testConfig.topics,
        question_count: testConfig.questionCount,
        difficulty: testConfig.difficulty
      };

      const response = await fetch(`${API_BASE_URL}/api/ai/generate-test-questions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestData)
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setGeneratedTest(result);
          setActiveStep(3); // Move to final step
        } else {
          throw new Error(result.error || 'Test generation failed');
        }
      } else {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

    } catch (error) {
      console.error('Error generating test:', error);
      alert('Failed to generate personalized test: ' + error.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleNext = () => {
    setActiveStep((prevActiveStep) => prevActiveStep + 1);
  };

  const handleBack = () => {
    setActiveStep((prevActiveStep) => prevActiveStep - 1);
  };

  const getPersonalizationLevel = () => {
    if (!generatedTest) return 0;
    return generatedTest.metadata?.personalization_level || 0;
  };

  const getPersonalizationColor = (level) => {
    if (level >= 0.8) return '#4caf50'; // Green
    if (level >= 0.6) return '#ff9800'; // Orange
    if (level >= 0.4) return '#2196f3'; // Blue
    return '#9e9e9e'; // Gray
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
        <CircularProgress size={60} />
        <Typography sx={{ ml: 2 }}>Loading AI personalization data...</Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Alert severity="warning" sx={{ mb: 3 }}>
          <Typography variant="h6">Component Error</Typography>
          <Typography>{error}</Typography>
          <Button
            variant="outlined"
            onClick={() => {
              setError(null);
              loadUserData();
            }}
            sx={{ mt: 2 }}
          >
            Retry
          </Button>
        </Alert>
      </Container>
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
              🧠 Agentic Test Generator
            </Typography>
            <Typography variant="subtitle1" sx={{ opacity: 0.9 }}>
              AI-powered personalized question generation from your content
            </Typography>
          </Box>
        </Box>

        {personalizationInsights && (
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} sm={3}>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h6">{personalizationInsights.system_stats.total_users}</Typography>
                <Typography variant="caption">Total Users</Typography>
              </Box>
            </Grid>
            <Grid item xs={12} sm={3}>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h6">{availableSubjects.length}</Typography>
                <Typography variant="caption">Subjects Available</Typography>
              </Box>
            </Grid>
            <Grid item xs={12} sm={3}>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h6">{availableTopics.length}</Typography>
                <Typography variant="caption">Topics Covered</Typography>
              </Box>
            </Grid>
            <Grid item xs={12} sm={3}>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h6">
                  {((personalizationInsights.system_stats?.average_personalization_level || 0) * 100).toFixed(0)}%
                </Typography>
                <Typography variant="caption">Avg Personalization</Typography>
              </Box>
            </Grid>
          </Grid>
        )}
      </Paper>

      {/* Stepper */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Stepper activeStep={activeStep} orientation="vertical">

          {/* Step 1: AI Analysis */}
          <Step>
            <StepLabel>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Analytics sx={{ mr: 1 }} />
                AI Analysis & User Profiling
              </Box>
            </StepLabel>
            <StepContent>
              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <Card sx={{ p: 2 }}>
                    <Typography variant="h6" gutterBottom>
                      <Insights sx={{ mr: 1, verticalAlign: 'middle' }} />
                      User Profile Analysis
                    </Typography>

                    {userProfile ? (
                      <List dense>
                        <ListItem>
                          <ListItemIcon><School /></ListItemIcon>
                          <ListItemText
                            primary="Learning Style"
                            secondary={userProfile.learning_style || 'Balanced'}
                          />
                        </ListItem>
                        <ListItem>
                          <ListItemIcon><Target /></ListItemIcon>
                          <ListItemText
                            primary="Average Accuracy"
                            secondary={`${((userProfile.average_accuracy || 0) * 100).toFixed(1)}%`}
                          />
                        </ListItem>
                        <ListItem>
                          <ListItemIcon><TrendingUp /></ListItemIcon>
                          <ListItemText
                            primary="Questions Attempted"
                            secondary={userProfile.total_questions_attempted || 0}
                          />
                        </ListItem>
                        {userProfile.weak_areas && userProfile.weak_areas.length > 0 && (
                          <ListItem>
                            <ListItemIcon><Warning color="warning" /></ListItemIcon>
                            <ListItemText
                              primary="Focus Areas"
                              secondary={userProfile.weak_areas.slice(0, 3).join(', ')}
                            />
                          </ListItem>
                        )}
                        {userProfile.strong_areas && userProfile.strong_areas.length > 0 && (
                          <ListItem>
                            <ListItemIcon><Star color="success" /></ListItemIcon>
                            <ListItemText
                              primary="Strong Areas"
                              secondary={userProfile.strong_areas.slice(0, 3).join(', ')}
                            />
                          </ListItem>
                        )}
                      </List>
                    ) : (
                      <Alert severity="info">
                        <Typography variant="body2">
                          New user detected. The AI will create an initial profile and adapt as you take more tests.
                        </Typography>
                      </Alert>
                    )}
                  </Card>
                </Grid>

                <Grid item xs={12} md={6}>
                  <Card sx={{ p: 2 }}>
                    <Typography variant="h6" gutterBottom>
                      <AutoAwesome sx={{ mr: 1, verticalAlign: 'middle' }} />
                      AI Recommendations
                    </Typography>

                    {userAnalytics?.analytics?.insights ? (
                      <List dense>
                        {userAnalytics.analytics.insights.map((insight, index) => (
                          <ListItem key={index}>
                            <ListItemIcon><Lightbulb color="primary" /></ListItemIcon>
                            <ListItemText primary={insight} />
                          </ListItem>
                        ))}
                      </List>
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        Take a few tests to get personalized AI recommendations!
                      </Typography>
                    )}
                  </Card>
                </Grid>
              </Grid>

              <Box sx={{ mt: 2 }}>
                <Button variant="contained" onClick={handleNext} sx={{ mr: 1 }}>
                  Continue to Personalization
                </Button>
              </Box>
            </StepContent>
          </Step>

          {/* Step 2: Personalization Settings */}
          <Step>
            <StepLabel>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Psychology sx={{ mr: 1 }} />
                Personalization Configuration
              </Box>
            </StepLabel>
            <StepContent>
              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <Card sx={{ p: 2 }}>
                    <Typography variant="h6" gutterBottom>Subject Selection</Typography>
                    <FormControl component="fieldset">
                      <RadioGroup
                        value={testConfig.subject}
                        onChange={(e) => setTestConfig(prev => ({ ...prev, subject: e.target.value }))}
                      >
                        {availableSubjects.map((subject) => (
                          <FormControlLabel
                            key={subject}
                            value={subject}
                            control={<Radio />}
                            label={
                              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                <Typography>{subject}</Typography>
                                {userProfile?.subject_strengths?.[subject] && (
                                  <Chip
                                    size="small"
                                    label={`${((userProfile.subject_strengths[subject] || 0) * 100).toFixed(0)}%`}
                                    color="primary"
                                    sx={{ ml: 1 }}
                                  />
                                )}
                              </Box>
                            }
                          />
                        ))}
                      </RadioGroup>
                    </FormControl>
                  </Card>
                </Grid>

                <Grid item xs={12} md={6}>
                  <Card sx={{ p: 2 }}>
                    <Typography variant="h6" gutterBottom>Difficulty & Count</Typography>

                    <FormControl component="fieldset" sx={{ mb: 3 }}>
                      <FormLabel component="legend">Difficulty Level</FormLabel>
                      <RadioGroup
                        value={testConfig.difficulty}
                        onChange={(e) => setTestConfig(prev => ({ ...prev, difficulty: e.target.value }))}
                      >
                        <FormControlLabel value="easy" control={<Radio />} label="Easy" />
                        <FormControlLabel value="medium" control={<Radio />} label="Medium" />
                        <FormControlLabel value="hard" control={<Radio />} label="Hard" />
                        <FormControlLabel
                          value="adaptive"
                          control={<Radio />}
                          label={
                            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                              <Typography>Adaptive (AI Recommended)</Typography>
                              <Chip size="small" label="🧠 AI" color="secondary" sx={{ ml: 1 }} />
                            </Box>
                          }
                        />
                      </RadioGroup>
                    </FormControl>

                    <Typography gutterBottom>Number of Questions: {testConfig.questionCount}</Typography>
                    <Slider
                      value={testConfig.questionCount}
                      onChange={(e, value) => setTestConfig(prev => ({ ...prev, questionCount: value }))}
                      min={5}
                      max={25}
                      step={5}
                      marks
                      valueLabelDisplay="auto"
                    />
                  </Card>
                </Grid>
              </Grid>

              <Box sx={{ mt: 2 }}>
                <Button variant="contained" onClick={handleNext} sx={{ mr: 1 }}>
                  Configure Test
                </Button>
                <Button onClick={handleBack}>Back</Button>
              </Box>
            </StepContent>
          </Step>

          {/* Step 3: Final Configuration */}
          <Step>
            <StepLabel>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Speed sx={{ mr: 1 }} />
                Final Configuration & Preview
              </Box>
            </StepLabel>
            <StepContent>
              <Card sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom>Test Configuration Summary</Typography>

                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="body2" color="text.secondary">Subject</Typography>
                    <Typography variant="h6">{testConfig.subject}</Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="body2" color="text.secondary">Question Count</Typography>
                    <Typography variant="h6">{testConfig.questionCount}</Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="body2" color="text.secondary">Difficulty</Typography>
                    <Typography variant="h6" sx={{ textTransform: 'capitalize' }}>
                      {testConfig.difficulty}
                      {testConfig.difficulty === 'adaptive' && (
                        <Chip size="small" label="🧠 AI Optimized" color="secondary" sx={{ ml: 1 }} />
                      )}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="body2" color="text.secondary">Personalization</Typography>
                    <Typography variant="h6">
                      <CheckCircle color="success" sx={{ mr: 1, verticalAlign: 'middle' }} />
                      Enabled
                    </Typography>
                  </Grid>
                </Grid>

                <Divider sx={{ my: 2 }} />

                <Alert severity="info" sx={{ mb: 2 }}>
                  <Typography variant="body2">
                    🧠 <strong>AI Personalization Active:</strong> Questions will be generated from your uploaded content
                    using advanced AI agents that analyze your learning patterns and adapt to your performance.
                  </Typography>
                </Alert>
              </Card>

              <Box sx={{ mt: 2 }}>
                <Button
                  variant="contained"
                  size="large"
                  onClick={generatePersonalizedTest}
                  disabled={isGenerating}
                  startIcon={isGenerating ? <CircularProgress size={20} /> : <PlayArrow />}
                  sx={{ mr: 1 }}
                >
                  {isGenerating ? 'Generating AI Test...' : 'Generate Personalized Test'}
                </Button>
                <Button onClick={handleBack}>Back</Button>
              </Box>
            </StepContent>
          </Step>

          {/* Step 4: Generated Test */}
          <Step>
            <StepLabel>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <CheckCircle sx={{ mr: 1 }} />
                Test Generated Successfully
              </Box>
            </StepLabel>
            <StepContent>
              {generatedTest && (
                <Card sx={{ p: 3 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <CheckCircle color="success" sx={{ mr: 1 }} />
                    <Typography variant="h6">
                      Personalized Test Ready!
                    </Typography>
                  </Box>

                  <Grid container spacing={2} sx={{ mb: 3 }}>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="body2" color="text.secondary">Questions Generated</Typography>
                      <Typography variant="h6">{generatedTest.questions?.length || 0}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="body2" color="text.secondary">Generation Method</Typography>
                      <Typography variant="h6" sx={{ textTransform: 'capitalize' }}>
                        {generatedTest.metadata?.generation_method?.replace('_', ' ') || 'AI Generated'}
                      </Typography>
                    </Grid>
                    <Grid item xs={12}>
                      <Typography variant="body2" color="text.secondary">Personalization Level</Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                        <LinearProgress
                          variant="determinate"
                          value={getPersonalizationLevel() * 100}
                          sx={{
                            flexGrow: 1,
                            mr: 2,
                            height: 8,
                            borderRadius: 4,
                            '& .MuiLinearProgress-bar': {
                              backgroundColor: getPersonalizationColor(getPersonalizationLevel())
                            }
                          }}
                        />
                        <Typography variant="body2" fontWeight="bold">
                          {(getPersonalizationLevel() * 100).toFixed(0)}%
                        </Typography>
                      </Box>
                    </Grid>
                  </Grid>

                  {generatedTest.metadata?.ai_agents_used && (
                    <Alert severity="success" sx={{ mb: 2 }}>
                      <Typography variant="body2">
                        <strong>🧠 AI Agents Used:</strong> {generatedTest.metadata.ai_agents_used.join(', ').replace(/_/g, ' ')}
                      </Typography>
                    </Alert>
                  )}

                  <Box sx={{ display: 'flex', gap: 2 }}>
                    <Button
                      variant="contained"
                      size="large"
                      startIcon={<PlayArrow />}
                      onClick={() => {
                        // Store test data and navigate to test taking page
                        localStorage.setItem('currentTest', JSON.stringify({
                          questions: generatedTest.questions,
                          testId: generatedTest.test_id,
                          metadata: generatedTest.metadata,
                          timeLimit: 60, // Default 1 hour
                          testType: testConfig.subject.toLowerCase(),
                          isPersonalized: true
                        }));
                        window.location.href = '/takeTest';
                      }}
                    >
                      Take Test Now
                    </Button>
                    <Button
                      variant="outlined"
                      startIcon={<Refresh />}
                      onClick={() => {
                        setGeneratedTest(null);
                        setActiveStep(0);
                      }}
                    >
                      Generate Another Test
                    </Button>
                  </Box>
                </Card>
              )}
            </StepContent>
          </Step>
        </Stepper>
      </Paper>
    </Container>
  );
}
