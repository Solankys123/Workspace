import type { PortfolioContent } from '../shared/schema';
import { demoPortfolio } from './demo';

const workflows: Record<string, NonNullable<PortfolioContent['projects'][number]['workflow']>> = {
  'signal-house': [
    { title: 'Arrival', description: 'Orient the visitor with a shared site map and route names.' },
    { title: 'Decision points', description: 'Pair plain-language names and geometric markers with room numbers.' },
    { title: 'Visitor guide', description: 'Carry the same route structure into a lightweight mobile guide.' },
  ],
  'field-notes': [
    { title: 'Capture', description: 'Collect a location, conditions, and a freeform field observation.' },
    { title: 'Organize', description: 'Group observations chronologically or by subject.' },
    { title: 'Publish', description: 'Apply a shared grid across the digital archive and printed sample spreads.' },
  ],
  'common-form': [
    { title: 'Choose a room', description: 'Enter the guide from any room without committing to a fixed tour.' },
    { title: 'Explore material', description: 'Use short prompts to connect the works with fuller descriptions.' },
    { title: 'Return to the list', description: 'Return to the room list at any point along the text route.' },
  ],
};

export const immersiveDemo: PortfolioContent = {
  ...demoPortfolio,
  presentation: { theme: 'immersive', defaultMode: 'theme', palette: 'ion', motion: 'full', projects: 'exhibition' },
  projects: demoPortfolio.projects.map((project, index) => ({
    ...project, featured: index === 0, workflow: workflows[project.slug],
  })),
};
