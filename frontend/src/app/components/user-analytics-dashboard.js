'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../lib/auth';
import { getApiUrl } from '../../lib/config';
import {
    Box,
    Typography,
    Grid,
    Paper,
    Chip,
    List,
    CircularProgress,
    Button,
    useTheme,
    IconButton,
    Avatar
} from '@mui/material';
import {
    School,
    TrendingUp,
    TrendingDown,
    AutoAwesome,
    Refresh,
    CheckCircle,
    Warning,
    Bolt,
    EmojiEvents,
    Timer,
    TrackChanges,
    ArrowForward
} from '@mui/icons-material';

export default function UserAnalyticsDashboard({ userId: propUserId }) {
    const { userId: authUserId } = useAuth();
    const userId = propUserId || authUserId;

    const [userAnalytics, setUserAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (userId) {
            loadAnalyticsData();
        }
    }, [userId]);

    const loadAnalyticsData = async () => {
        try {
            setLoading(true);
            setError(null);
            const analyticsResponse = await fetch(`${getApiUrl()}/api/ai/user-analytics/${userId}`);
            if (analyticsResponse.ok) {
                const analyticsData = await analyticsResponse.json();
                if (analyticsData.success) {
                    setUserAnalytics(analyticsData);
                } else {
                    throw new Error(analyticsData.error || 'Failed to load analytics');
                }
            } else {
                throw new Error(`HTTP ${analyticsResponse.status}: Failed to load user analytics`);
            }
        } catch (error) {
            console.error('Error loading analytics data:', error);
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    // E-ducate style card: Clean, soft shadow, rounded
    const CleanCard = ({ children, sx = {}, className = "", ...props }) => (
        <Paper
            elevation={0}
            className={`bg-white dark:bg-[#1e293b] border border-gray-200 dark:border-gray-700 ${className}`}
            sx={{
                p: 3,
                borderRadius: '24px',
                boxShadow: '0px 4px 25px rgba(0, 0, 0, 0.03)',
                height: '100%',
                transition: 'transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out',
                '&:hover': {
                    transform: 'translateY(-2px)',
                    boxShadow: '0px 12px 30px rgba(0, 0, 0, 0.05)',
                },
                ...sx
            }}
            {...props}
        >
            {children}
        </Paper>
    );

    const MetricItem = ({ icon, label, value, color }) => (
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
            <Box sx={{ position: 'relative', width: 80, height: 80, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {/* Outer Glowing Ring (Partial) */}
                <Box sx={{
                    position: 'absolute',
                    top: -5,
                    left: -5,
                    right: -5,
                    bottom: -5,
                    borderRadius: '50%',
                    border: '3px solid transparent',
                    borderTopColor: `${color}40`,
                    borderRightColor: `${color}40`,
                    transform: 'rotate(-45deg)',
                    boxShadow: `0 0 15px ${color}10`
                }} />

                {/* 3D Sphere Button */}
                <Box sx={{
                    width: 64,
                    height: 64,
                    borderRadius: '50%',
                    background: 'linear-gradient(145deg, #ffffff, #f3f4f6)',
                    // Dark mode adjustment using className not sx for gradient
                    className: "dark:from-gray-700 dark:to-gray-800",
                    boxShadow: `
                        5px 5px 15px rgba(0,0,0,0.05),
                        -5px -5px 15px rgba(255,255,255,0.8),
                        inset 0 0 0 2px rgba(255,255,255,0.5)
                    `,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 2,
                    position: 'relative',
                    transition: 'transform 0.2s ease',
                    color: color,
                    '&:hover': {
                        transform: 'translateY(-2px)'
                    }
                }}>
                    {React.cloneElement(icon, { sx: { fontSize: 32, filter: `drop-shadow(0 2px 4px ${color}30)` } })}
                </Box>
            </Box>

            <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h4" fontWeight="800" className="text-gray-900 dark:text-white" sx={{
                    mb: 0.5,
                    fontSize: '1.75rem',
                    textShadow: '0 2px 10px rgba(0,0,0,0.05)'
                }}>
                    {value}
                </Typography>
                <Typography variant="body2" className="text-slate-500 dark:text-slate-400" sx={{
                    fontWeight: 600,
                    fontSize: '0.9rem',
                    letterSpacing: '0.01em'
                }}>
                    {label}
                </Typography>
            </Box>
        </Box>
    );

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '200px' }}>
                <CircularProgress size={32} sx={{ color: '#22c55e' }} />
            </Box>
        );
    }

    if (error || !userAnalytics) return null;

    const { profile, analytics, performance_summary } = userAnalytics;

    return (
        <Box sx={{ width: '100%' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
                <Typography variant="h5" fontWeight="900" className="text-gray-900 dark:text-white" sx={{ letterSpacing: '-0.02em' }}>
                    AI Insights
                </Typography>
                <IconButton
                    onClick={loadAnalyticsData}
                    size="small"
                    className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-400 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700"
                    sx={{
                        border: '1px solid',
                        p: 1
                    }}
                >
                    <Refresh fontSize="small" />
                </IconButton>
            </Box>

            {/* Bento Grid */}
            <Box sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                gap: 3
            }}>
                {/* Card 1: Subject Mastery */}
                <CleanCard>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
                        <Typography variant="h6" fontWeight="800" className="text-gray-900 dark:text-white" sx={{ fontSize: '1.1rem' }}>Subject Mastery</Typography>
                        <Chip
                            label="Live Data"
                            size="small"
                            className="bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300"
                            sx={{
                                fontWeight: 700,
                                fontSize: '0.7rem',
                                borderRadius: '8px',
                                height: '24px'
                            }}
                        />
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-around', alignItems: 'flex-end', height: 220, px: 2, pb: 2 }}>
                        {profile.subject_strengths && Object.entries(profile.subject_strengths).map(([subject, strength]) => {
                            let potionColor = '#3b82f6'; // Physics
                            let shadowColor = 'rgba(59, 130, 246, 0.4)';

                            if (subject === 'Chemistry') {
                                potionColor = '#db2777'; // Chemistry
                                shadowColor = 'rgba(219, 39, 119, 0.4)';
                            }
                            if (subject === 'Mathematics') {
                                potionColor = '#f59e0b'; // Math
                                shadowColor = 'rgba(245, 158, 11, 0.4)';
                            }

                            const heightPercentage = Math.round(strength * 100);

                            return (
                                <Box key={subject} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5, height: '100%', justifyContent: 'flex-end' }}>
                                    {/* The Vial Container */}
                                    <Box className="bg-white/50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-600" sx={{
                                        position: 'relative',
                                        width: 50,
                                        height: '75%',
                                        border: '2px solid',
                                        borderTop: 'none',
                                        borderRadius: '0 0 25px 25px',
                                        boxShadow: 'inset 0 0 15px rgba(0,0,0,0.03), 0 4px 6px rgba(0,0,0,0.02)',
                                        overflow: 'hidden',
                                        display: 'flex',
                                        alignItems: 'flex-end',
                                        transition: 'all 0.3s ease',
                                        '&:hover': {
                                            transform: 'translateY(-2px)',
                                            boxShadow: `0 8px 15px ${shadowColor}`,
                                            borderColor: potionColor
                                        }
                                    }}>
                                        {/* Glass Highlight */}
                                        <Box sx={{
                                            position: 'absolute',
                                            top: 0,
                                            left: 8,
                                            width: 4,
                                            height: '90%',
                                            bgcolor: 'rgba(255,255,255,0.7)',
                                            borderRadius: 2,
                                            zIndex: 20,
                                            pointerEvents: 'none'
                                        }} />

                                        {/* The Magic Liquid */}
                                        <Box sx={{
                                            position: 'relative',
                                            width: '100%',
                                            height: `${heightPercentage}%`,
                                            bgcolor: potionColor,
                                            background: `linear-gradient(180deg, ${potionColor} 0%, ${potionColor}dd 100%)`,
                                            transition: 'height 1.5s cubic-bezier(0.34, 1.56, 0.64, 1)',
                                            boxShadow: `0 0 20px ${shadowColor}`,
                                            zIndex: 10
                                        }} />
                                    </Box>

                                    {/* Labels */}
                                    <Box sx={{ textAlign: 'center' }}>
                                        <Typography variant="caption" fontWeight="700" className="text-slate-800 dark:text-slate-300" sx={{ display: 'block', mb: 0.5 }}>
                                            {subject.substring(0, 4)}
                                        </Typography>
                                        <Typography variant="body2" fontWeight="800" sx={{ color: potionColor }}>
                                            {heightPercentage}%
                                        </Typography>
                                    </Box>
                                </Box>
                            );
                        })}
                    </Box>
                </CleanCard>

                {/* Card 2: AI Coach */}
                <CleanCard
                    className="bg-gradient-to-br from-white to-green-50 dark:from-green-900/10 dark:to-green-900/5"
                    sx={{
                        border: '1px solid',
                        borderColor: 'rgba(187, 247, 208, 0.5)',
                        position: 'relative',
                        overflow: 'hidden',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between'
                    }}
                >
                    {/* Decorative blobs */}
                    <Box sx={{ position: 'absolute', top: -20, right: -20, width: 150, height: 150, background: 'radial-gradient(circle, rgba(34,197,94,0.1) 0%, rgba(34,197,94,0) 70%)', borderRadius: '50%' }} />
                    <Box sx={{ position: 'absolute', bottom: -10, left: -10, width: 100, height: 100, background: 'radial-gradient(circle, rgba(34,197,94,0.05) 0%, rgba(34,197,94,0) 70%)', borderRadius: '50%' }} />

                    <Box sx={{ position: 'relative', zIndex: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                            <Box className="bg-white dark:bg-green-900/30 text-green-600 dark:text-green-400 shadow-sm" sx={{
                                p: 1.5,
                                borderRadius: '16px',
                                display: 'flex'
                            }}>
                                <AutoAwesome sx={{ fontSize: 24 }} />
                            </Box>
                            <Box>
                                <Typography variant="h6" fontWeight="800" className="text-green-900 dark:text-green-300" sx={{ lineHeight: 1.2 }}>AI Coach</Typography>
                                <Typography variant="caption" className="text-green-800 dark:text-green-400" sx={{ fontWeight: 600 }}>Personalized Strategy</Typography>
                            </Box>
                        </Box>
                        <Box className="bg-white/60 dark:bg-black/20 backdrop-blur-md border border-white/80 dark:border-white/10" sx={{
                            p: 2.5,
                            borderRadius: '16px',
                        }}>
                            <Typography variant="body2" className="text-green-700 dark:text-green-200" sx={{ lineHeight: 1.8, fontWeight: 600 }}>
                                &quot;{analytics?.insights?.[0] || "Consistency is key! Keep practicing to unlock deeper insights into your learning patterns."}&quot;
                            </Typography>
                        </Box>
                    </Box>
                    <Button
                        variant="contained"
                        endIcon={<ArrowForward />}
                        className="bg-green-600 hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-600"
                        sx={{
                            mt: 3,
                            color: 'white',
                            fontWeight: 700,
                            textTransform: 'none',
                            borderRadius: '12px',
                            boxShadow: '0 4px 12px rgba(22, 163, 74, 0.25)',
                            alignSelf: 'flex-start',
                            px: 3,
                            py: 1.2,
                            fontSize: '0.9rem'
                        }}
                    >
                        View Full Report
                    </Button>
                </CleanCard>

                {/* Card 3: Performance Stats */}
                <CleanCard>
                    <Typography variant="h6" fontWeight="800" className="text-gray-900 dark:text-white" sx={{ mb: 4, fontSize: '1.1rem' }}>Performance Stats</Typography>
                    <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 2 }}>
                        <MetricItem icon={<Bolt />} value={`${(profile.average_accuracy * 100).toFixed(0)}%`} label="Avg Accuracy" color="#f59e0b" />
                        <MetricItem icon={<EmojiEvents />} value={profile.total_questions_attempted} label="Questions" color="#10b981" />
                        <MetricItem icon={<Timer />} value={performance_summary.total_sessions} label="Sessions" color="#3b82f6" />
                    </Box>
                </CleanCard>

                {/* Card 4: Focus Areas */}
                <CleanCard>
                    <Typography variant="h6" fontWeight="800" className="text-gray-900 dark:text-white" sx={{ mb: 3, fontSize: '1.1rem' }}>Focus Areas</Typography>

                    <Box sx={{ mb: 4 }}>
                        <Typography variant="caption" fontWeight="700" className="text-rose-500 dark:text-rose-400" sx={{ mb: 1.5, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <TrendingDown sx={{ fontSize: 16 }} /> NEEDS ATTENTION
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
                            {profile.weak_areas?.slice(0, 4).map((area, i) => (
                                <Chip
                                    key={i}
                                    label={area}
                                    size="small"
                                    className="bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/30"
                                    sx={{
                                        fontWeight: 600,
                                        borderRadius: '8px',
                                        px: 0.5,
                                        height: '28px'
                                    }}
                                />
                            ))}
                            {(!profile.weak_areas || profile.weak_areas.length === 0) && (
                                <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>Great job! No weak spots detected yet.</Typography>
                            )}
                        </Box>
                    </Box>

                    {profile.strong_areas?.length > 0 && (
                        <Box>
                            <Typography variant="caption" fontWeight="700" className="text-emerald-600 dark:text-emerald-400" sx={{ mb: 1.5, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                <TrendingUp sx={{ fontSize: 16 }} /> STRONG TOPICS
                            </Typography>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
                                {profile.strong_areas.slice(0, 3).map((area, i) => (
                                    <Chip
                                        key={i}
                                        label={area}
                                        size="small"
                                        className="bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/30"
                                        sx={{
                                            fontWeight: 600,
                                            borderRadius: '8px',
                                            px: 0.5,
                                            height: '28px'
                                        }}
                                    />
                                ))}
                            </Box>
                        </Box>
                    )}
                </CleanCard>
            </Box>
        </Box>
    );
}
