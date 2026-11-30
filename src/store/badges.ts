import { CYBER_SCENARIOS } from '@/content/cyber/scenarios';
import { CURRICULUM } from '@/content/curriculum';
import type { ProgressData } from './progress';
import { dayProgress } from './selectors';

/** Badges fonctionnels : chacun atteste une compétence démontrée par une action vérifiée dans l'application. */
export type Badge = { id: string; title: string; proof: string; earned: boolean; how: string };

export const computeBadges = (data: ProgressData): Badge[] => {
  const mastered = (ids: string[]) => ids.every((id) => {
    const day = CURRICULUM.find((d) => d.id === id);
    const st = day ? dayProgress(day, data).status : 'notStarted';
    return st === 'mastered' || st === 'masteredAssisted';
  });
  const contained = CYBER_SCENARIOS.filter((s) => data.cyber[s.id]?.best.blocked).length;
  const competition = data.simHistory.filter((r) => r.mode === 'competition');
  return [
    { id: 'code', title: 'Bases du code', proof: 'Jours 01 et 02 validés', earned: mastered(['d01', 'd02']), how: 'Valider les exercices et quiz des jours 01 et 02.' },
    { id: 'api', title: 'Lecteur d’API', proof: 'GET 200 et POST 201 obtenus dans l’API Workbench', earned: Boolean(data.labs['api-get'] && data.labs['api-post']), how: 'Réussir API-01 et API-02 dans le Laboratory.' },
    { id: 'agent', title: 'Agent sous contrôle', proof: 'Missions AG-01, AG-02 et AG-03 réussies (refus côté exécuteur démontré)', earned: Boolean(data.labs['agent-ag01'] && data.labs['agent-ag02'] && data.labs['agent-ag03']), how: 'Réussir les trois missions de l’Agent Builder.' },
    { id: 'injection', title: 'Détecteur d’injection', proof: 'Jour 07 validé et CY-01 + CY-02 contenues', earned: mastered(['d07']) && Boolean(data.cyber['cy-01']?.best.blocked && data.cyber['cy-02']?.best.blocked), how: 'Valider le jour 07 et contenir CY-01 et CY-02.' },
    { id: 'range', title: 'Défense en profondeur', proof: `Attaques contenues : ${contained}/${CYBER_SCENARIOS.length}`, earned: contained === CYBER_SCENARIOS.length, how: 'Contenir les six scénarios du Cyber Range.' },
    { id: 'pressure', title: 'Sous pression', proof: competition.length ? `Meilleur score en compétition : ${Math.max(...competition.map((r) => r.total))}/100` : 'Aucune session en compétition', earned: competition.some((r) => r.total >= 60), how: 'Obtenir au moins 60/100 en mode compétition.' },
    { id: 'polyvalent', title: 'Polyvalent', proof: `${new Set(data.simHistory.map((r) => r.scenarioId)).size}/4 scénarios terminés`, earned: new Set(data.simHistory.map((r) => r.scenarioId)).size >= 3, how: 'Terminer au moins trois scénarios différents du simulateur.' },
    { id: 'ready', title: 'Prêt pour le jour J', proof: 'Les 12 journées validées', earned: mastered(CURRICULUM.map((d) => d.id)), how: 'Valider les 12 journées du programme.' },
  ];
};
