import { svgURI } from './util';

export type Platform = 'twitch' | 'kick' | 'youtube';

export const PLATFORM_ICON: Record<Platform, string> = {
  twitch: svgURI(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28"><path fill="#9146FF" d="M7 0 2 5v18h6v5l5-5h4l9-9V0z"/><path fill="#fff" d="M8 2h16v11l-4 4h-4l-3.5 3.5V17H8z"/><path fill="#9146FF" d="M19 5.5h2v6h-2zm-5.5 0h2v6h-2z"/></svg>',
  ),
  kick: svgURI(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="5" fill="#53FC18"/><path fill="#000" d="M5.5 4.5h4.5v3.8h1.6V6.4h1.7V4.5h4.5v5.7h-1.8v1.6h-1.8v.6h1.8v1.6h1.8v5.5h-4.5V18h-1.7v-1.9H10v3.4H5.5z"/></svg>',
  ),
  youtube: svgURI(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect x="1" y="4" width="22" height="16" rx="5" fill="#FF0000"/><path fill="#fff" d="M10 8.3v7.4l6.2-3.7z"/></svg>',
  ),
};