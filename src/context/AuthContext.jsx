import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

const THEME_COLORS = {
  // Apple Modern default & themeable accents
  AppleBlue: { accent: '#0071e3', accentLight: 'rgba(0, 113, 227, 0.09)', accentHover: '#0066cc', glow: 'rgba(0, 113, 227, 0.18)', border: 'rgba(0, 113, 227, 0.32)' },
  Indigo:    { accent: '#6366f1', accentLight: 'rgba(99, 102, 241, 0.10)', accentHover: '#4f46e5', glow: 'rgba(99, 102, 241, 0.18)', border: 'rgba(99, 102, 241, 0.32)' },
  Emerald:   { accent: '#10b981', accentLight: 'rgba(16, 185, 129, 0.10)', accentHover: '#059669', glow: 'rgba(16, 185, 129, 0.18)', border: 'rgba(16, 185, 129, 0.32)' },
  Sky:       { accent: '#0ea5e9', accentLight: 'rgba(14, 165, 233, 0.10)', accentHover: '#0284c7', glow: 'rgba(14, 165, 233, 0.18)', border: 'rgba(14, 165, 233, 0.32)' },
  Amber:     { accent: '#f59e0b', accentLight: 'rgba(245, 158, 11, 0.10)', accentHover: '#d97706', glow: 'rgba(245, 158, 11, 0.18)', border: 'rgba(245, 158, 11, 0.32)' },
  Rose:      { accent: '#f43f5e', accentLight: 'rgba(244, 63, 94, 0.10)',  accentHover: '#e11d48', glow: 'rgba(244, 63, 94, 0.18)', border: 'rgba(244, 63, 94, 0.32)' },
  Violet:    { accent: '#8b5cf6', accentLight: 'rgba(139, 92, 246, 0.10)', accentHover: '#7c3aed', glow: 'rgba(139, 92, 246, 0.18)', border: 'rgba(139, 92, 246, 0.32)' },
  Slate:     { accent: '#6e6e73', accentLight: 'rgba(110, 110, 115, 0.10)', accentHover: '#424245', glow: 'rgba(110, 110, 115, 0.18)', border: 'rgba(110, 110, 115, 0.32)' },

  // Backward compatibility with previous database profiles (Black was the old system default -> Apple Blue)
  Black:     { accent: '#0071e3', accentLight: 'rgba(0, 113, 227, 0.09)', accentHover: '#0066cc', glow: 'rgba(0, 113, 227, 0.18)', border: 'rgba(0, 113, 227, 0.32)' },
  White:     { accent: '#6e6e73', accentLight: 'rgba(110, 110, 115, 0.10)', accentHover: '#424245', glow: 'rgba(110, 110, 115, 0.18)', border: 'rgba(110, 110, 115, 0.32)' },
  Yellow:    { accent: '#f59e0b', accentLight: 'rgba(245, 158, 11, 0.10)', accentHover: '#d97706', glow: 'rgba(245, 158, 11, 0.18)', border: 'rgba(245, 158, 11, 0.32)' },
  Blue:      { accent: '#0071e3', accentLight: 'rgba(0, 113, 227, 0.09)', accentHover: '#0066cc', glow: 'rgba(0, 113, 227, 0.18)', border: 'rgba(0, 113, 227, 0.32)' },
  Green:     { accent: '#10b981', accentLight: 'rgba(16, 185, 129, 0.10)', accentHover: '#059669', glow: 'rgba(16, 185, 129, 0.18)', border: 'rgba(16, 185, 129, 0.32)' },
  Pink:      { accent: '#f43f5e', accentLight: 'rgba(244, 63, 94, 0.10)',  accentHover: '#e11d48', glow: 'rgba(244, 63, 94, 0.18)', border: 'rgba(244, 63, 94, 0.32)' },
  Brown:     { accent: '#d97706', accentLight: 'rgba(217, 119, 6, 0.10)',  accentHover: '#b45309', glow: 'rgba(217, 119, 6, 0.18)', border: 'rgba(217, 119, 6, 0.32)' },
};

const LIGHT_APPLE_BG = { isDark: false, primary: '#ffffff', secondary: '#f5f5f7', card: '#ffffff', cardHover: '#f5f5f7', input: '#ffffff', border: '#d2d2d7' };

const BG_THEMES = {
  Light:     LIGHT_APPLE_BG,
  // Legacy DB auto-default 'Dark' now maps to Apple Modern Light default
  Dark:      LIGHT_APPLE_BG,
  Navy:      { isDark: true, primary: '#060d1a', secondary: '#0b162c', card: '#0f1f3d', cardHover: '#162b54', input: '#0a1426', border: 'rgba(56, 189, 248, 0.15)' },
  Forest:    { isDark: true, primary: '#051009', secondary: '#0a1d12', card: '#0e291a', cardHover: '#143824', input: '#08170e', border: 'rgba(34, 197, 94, 0.15)' },
  Wine:      { isDark: true, primary: '#13060c', secondary: '#1e0a13', card: '#2b0f1b', cardHover: '#381423', input: '#15070d', border: 'rgba(244, 63, 94, 0.15)' },
  Midnight:  { isDark: true, primary: '#060614', secondary: '#0b0b24', card: '#111136', cardHover: '#171747', input: '#09091d', border: 'rgba(129, 140, 248, 0.15)' },
  Charcoal:  { isDark: true, primary: '#0b0b0d', secondary: '#111115', card: '#16161b', cardHover: '#1d1d24', input: '#0d0d10', border: 'rgba(255, 255, 255, 0.10)' },
  Coffee:    { isDark: true, primary: '#110b07', secondary: '#1b120c', card: '#261911', cardHover: '#322117', input: '#140d08', border: 'rgba(217, 119, 6, 0.15)' },
};

const COLOR_MODE_STORAGE_KEY = 'teamspace_color_mode';

const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [colorMode, setColorMode] = useState(() => {
    try {
      return localStorage.getItem(COLOR_MODE_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const applyTheme = (colorName) => {
    const theme = THEME_COLORS[colorName] || THEME_COLORS.AppleBlue;
    document.documentElement.style.setProperty('--accent', theme.accent);
    document.documentElement.style.setProperty('--accent-light', theme.accentLight);
    document.documentElement.style.setProperty('--accent-hover', theme.accentHover);
    document.documentElement.style.setProperty('--accent-glow', theme.glow);
    document.documentElement.style.setProperty('--accent-border', theme.border || 'rgba(0, 113, 227, 0.32)');
  };

  const applyBackground = (bgName, forcedMode = null) => {
    const activeMode = forcedMode || colorMode;
    let resolvedBg = BG_THEMES[bgName];
    if (activeMode === 'light') {
      resolvedBg = BG_THEMES.Light;
    } else if (!resolvedBg || !resolvedBg.isDark) {
      resolvedBg = BG_THEMES.Charcoal;
    }

    document.documentElement.dataset.theme = resolvedBg.isDark ? 'dark' : 'light';
    document.documentElement.style.setProperty('--bg-primary', resolvedBg.primary);
    document.documentElement.style.setProperty('--bg-secondary', resolvedBg.secondary);
    document.documentElement.style.setProperty('--bg-card', resolvedBg.card);
    document.documentElement.style.setProperty('--bg-card-hover', resolvedBg.cardHover);
    document.documentElement.style.setProperty('--bg-input', resolvedBg.input);
    document.documentElement.style.setProperty('--border', resolvedBg.border);
  };

  const switchColorMode = (nextMode, preferredBg = null) => {
    const resolvedMode = nextMode === 'dark' ? 'dark' : 'light';
    setColorMode(resolvedMode);
    try {
      localStorage.setItem(COLOR_MODE_STORAGE_KEY, resolvedMode);
    } catch {}
    const bgCandidate = preferredBg || profile?.bg_color || (resolvedMode === 'dark' ? 'Charcoal' : 'Light');
    applyBackground(bgCandidate, resolvedMode);
  };

  const toggleColorMode = () => {
    switchColorMode(colorMode === 'dark' ? 'light' : 'dark');
  };

  useEffect(() => {
    const fetchSession = async () => {
      try {
        const { data: { session: initialSession }, error } = await supabase.auth.getSession();
        if (error) throw error;
        setSession(initialSession);
        setUser(initialSession?.user ?? null);
        if (initialSession?.user) {
          await fetchProfile(initialSession.user.id);
        }
      } catch (err) {
        console.error('Error fetching session:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchSession();
    applyBackground(profile?.bg_color || 'Light', colorMode);
    applyTheme(profile?.theme_color || 'AppleBlue');

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, currentSession) => {
        setSession(currentSession);
        setUser(currentSession?.user ?? null);
        if (currentSession?.user) {
          await fetchProfile(currentSession.user.id);
        } else {
          setProfile(null);
          applyTheme('AppleBlue');
          applyBackground(colorMode === 'dark' ? 'Charcoal' : 'Light', colorMode);
        }
      }
    );

    return () => {
      authListener?.subscription.unsubscribe();
    };
  }, []);

  const fetchProfile = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('Error fetching profile:', error);
      } else {
        setProfile(data);
        if (data?.theme_color) applyTheme(data.theme_color);
        applyBackground(data?.bg_color || 'Light', colorMode);
      }
    } catch (err) {
      console.error('Error in fetchProfile:', err);
    }
  };

  const updateProfile = (newProfile) => {
    setProfile(newProfile);
    if (newProfile?.theme_color) applyTheme(newProfile.theme_color);
    if (newProfile?.bg_color) applyBackground(newProfile.bg_color, colorMode);
  };

  const signOut = async () => {
    try {
      await supabase.auth.signOut();
      setUser(null);
      setProfile(null);
      setSession(null);
      applyTheme('AppleBlue');
      applyBackground(colorMode === 'dark' ? 'Charcoal' : 'Light', colorMode);
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, profile, session, loading, colorMode, toggleColorMode, switchColorMode, signOut, updateProfile, applyTheme, applyBackground, THEME_COLORS, BG_THEMES }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
