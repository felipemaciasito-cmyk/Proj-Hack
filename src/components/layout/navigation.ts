import { BookOpen, FlaskConical, Gauge, Radar, Settings, ShieldHalf, Timer, type LucideIcon } from 'lucide-react';

export type NavItem = { to: string; label: string; short: string; icon: LucideIcon; description: string; primary: boolean };

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Tour de contrôle', short: 'Contrôle', icon: Radar, description: 'Vue d’ensemble et prochain objectif', primary: true },
  { to: '/academy', label: 'Academy', short: 'Academy', icon: BookOpen, description: 'Programme de 12 jours', primary: true },
  { to: '/lab', label: 'Laboratory', short: 'Lab', icon: FlaskConical, description: 'JavaScript, JSON, API, agents', primary: true },
  { to: '/cyber', label: 'Cyber Range', short: 'Cyber', icon: ShieldHalf, description: 'Attaques et défenses simulées', primary: true },
  { to: '/simulator', label: 'Simulateur', short: 'Simu', icon: Timer, description: 'Hackathon chronométré', primary: true },
  { to: '/progress', label: 'Progression', short: 'Progrès', icon: Gauge, description: 'Compétences et historique', primary: false },
  { to: '/settings', label: 'Paramètres', short: 'Réglages', icon: Settings, description: 'Affichage, données, réinitialisation', primary: false },
];
