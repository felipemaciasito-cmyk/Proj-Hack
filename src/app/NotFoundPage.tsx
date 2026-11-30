import { Compass } from 'lucide-react';
import { EmptyState } from '@/components/feedback/feedback';
import { ButtonLink } from '@/components/ui/primitives';

export const NotFoundPage = () => (
  <EmptyState icon={<Compass className="size-5" />} title="Destination introuvable" action={<ButtonLink to="/" variant="primary">Retour à la tour de contrôle</ButtonLink>}>
    Cette adresse ne correspond à aucun espace de PROJ HACK.
  </EmptyState>
);
