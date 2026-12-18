import { AcademicScrollStory } from './AcademicScrollStory';
import { AiWorkflowCards } from './AiWorkflowCards';
import { LiveAcademicGraph } from './LiveAcademicGraph';
import { ScrollBookParade } from './ScrollBookParade';

type Tone = 'home' | 'features' | 'journey' | 'help';

/** Shared Palmo-class scroll stack for public marketing routes. */
export function PublicScrollExtras({ tone = 'home' }: { tone?: Tone }) {
  return (
    <div className="mkt-scroll-stack">
      <AcademicScrollStory tone={tone} />
      <LiveAcademicGraph />
      <AiWorkflowCards />
      <ScrollBookParade />
    </div>
  );
}
