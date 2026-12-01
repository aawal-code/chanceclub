import type { ThemeName } from './App';

export const THEMES: { id: ThemeName; bg: string; surface: string; ink: string }[] = [
  { id: 'ink', bg: '#0b0b0c', surface: '#1c1c21', ink: '#f6f6f3' },
  { id: 'paper', bg: '#f3f2ee', surface: '#ffffff', ink: '#111110' },
  { id: 'midnight', bg: '#070b16', surface: '#121b2f', ink: '#eef2ff' },
  { id: 'sand', bg: '#efe7d8', surface: '#fbf6ec', ink: '#211b12' },
  { id: 'neon', bg: '#0a0614', surface: '#ff2bd6', ink: '#00e5ff' },
  { id: 'brutal', bg: '#ffe14d', surface: '#ff4fa3', ink: '#000000' },
  { id: 'terminal', bg: '#020a04', surface: '#0b2c16', ink: '#3dff7a' },
  { id: 'candy', bg: '#ffe6f2', surface: '#ff4f9f', ink: '#4a1d5c' },
  { id: 'forest', bg: '#0e1c16', surface: '#e3b04b', ink: '#f3ead2' },
  { id: 'newsprint', bg: '#e9e4d5', surface: '#c0271c', ink: '#141414' },
  { id: 'amber', bg: '#130b02', surface: '#ffb43a', ink: '#ffb43a' },
  { id: 'ocean', bg: '#04141a', surface: '#2de2c8', ink: '#e6fbff' },
  { id: 'sunset', bg: '#1a0b14', surface: '#ff7a45', ink: '#fff1e6' },
  { id: 'arctic', bg: '#e6f0f7', surface: '#1565c0', ink: '#0b1f33' },
  { id: 'blueprint', bg: '#0b2a5b', surface: '#ffd23f', ink: '#f2f7ff' },
  { id: 'handheld', bg: '#8bac0f', surface: '#0f380f', ink: '#0f380f' },
];
