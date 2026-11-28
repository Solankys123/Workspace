import { useId } from 'react';
import type { PortfolioContent } from '../../../shared/schema';

type Steps = NonNullable<PortfolioContent['projects'][number]['workflow']>;

export function Workflow({ steps }: { steps?: Steps }) {
  const group = useId();
  if (!steps?.length) return null;

  return (
    <section className="im-workflow" aria-label="Conceptual workflow">
      <p className="im-kicker">Conceptual workflow</p>
      <ol>
        {steps.map(({ title, description }, index) => (
          <li key={index}>
            <details name={group} open={index === 0}>
              <summary><span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{title}</summary>
              {description && <p>{description}</p>}
            </details>
          </li>
        ))}
      </ol>
    </section>
  );
}
