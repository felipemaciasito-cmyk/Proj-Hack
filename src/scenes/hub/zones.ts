export type ZoneId = 'academy' | 'lab' | 'cyber' | 'simulator';

export type Zone = { id: ZoneId; route: string; title: string; caption: string; angle: number };

/** Les zones 3D correspondent exactement aux destinations de navigation. */
export const ZONES: Zone[] = [
  { id: 'academy', route: '/academy', title: 'Academy', caption: '12 jours de cours, exercices et quiz', angle: Math.PI * 0.75 },
  { id: 'lab', route: '/lab', title: 'Laboratory', caption: 'JavaScript, JSON, API mock, agent à outils', angle: Math.PI * 0.25 },
  { id: 'cyber', route: '/cyber', title: 'Cyber Range', caption: 'Six attaques LLM simulées à contenir', angle: -Math.PI * 0.25 },
  { id: 'simulator', route: '/simulator', title: 'Simulateur', caption: 'Hackathon chronométré, 4 scénarios', angle: -Math.PI * 0.75 },
];

export const hasWebGL = (): boolean => {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
};
