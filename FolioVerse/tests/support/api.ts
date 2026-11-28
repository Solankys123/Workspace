import { randomUUID } from 'node:crypto';
import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { PortfolioContent } from '../../src/shared/schema';
import { expect } from './app';

export type OwnerState = {
  slug: string;
  content: PortfolioContent;
  draftRevision: number;
  publishedRevision: number | null;
  stateVersion: number;
  visibility: 'public' | 'private';
  assets: Array<{ id: string; width: number; height: number; bytes: number }>;
};

export const API = '/api/v1';
export const OWNER = `${API}/owner`;

export const greenWebp = Buffer.from('UklGRiwAAABXRUJQVlA4ICAAAAAwAQCdASoEAAQAAUAmJQAAgAAA/vfEI/+hXrL76NAAAA==', 'base64');
export const ochreWebp = Buffer.from('UklGRjoAAABXRUJQVlA4IC4AAADwAQCdASoEAAQAAUAmJaACdLoB+AAEyAAA/su3/9GH8MP4Yf30v/maJjmP16AA', 'base64');

export function originHeaders(origin: string, csrf?: string): Record<string, string> {
  return csrf ? { Origin: origin, 'X-CSRF-Token': csrf } : { Origin: origin };
}

export function expectNoStore(response: APIResponse) {
  const directives = response.headers()['cache-control']?.split(',').map((directive) => directive.trim());
  expect(directives).toEqual(expect.arrayContaining(['private', 'no-store']));
}

export async function create(request: APIRequestContext, origin: string, slug: string) {
  const response = await request.post(`${API}/portfolios`, {
    headers: originHeaders(origin),
    data: { name: 'Ari Fictional', role: 'Interaction designer', slug },
  });
  expect(response.status()).toBe(201);
  expectNoStore(response);
  const body = await response.json() as { slug: string; recoveryKey: string };
  expect(typeof body.recoveryKey === 'string' && body.recoveryKey.length >= 43).toBe(true);
  expect(response.headers()['set-cookie']?.toLowerCase().includes('httponly')).toBe(true);
  return body;
}

export async function session(request: APIRequestContext) {
  const response = await request.get(`${OWNER}/session`);
  expect(response.status()).toBe(200);
  expectNoStore(response);
  return await response.json() as { slug: string; csrfToken: string };
}

export async function state(request: APIRequestContext) {
  const response = await request.get(`${OWNER}/portfolio`);
  expect(response.status()).toBe(200);
  expectNoStore(response);
  return await response.json() as OwnerState;
}

export function update(request: APIRequestContext, origin: string, csrf: string, content: PortfolioContent, revision: number) {
  return request.patch(`${OWNER}/draft`, {
    headers: originHeaders(origin, csrf), data: { content, expectedRevision: revision },
  });
}

export function publish(request: APIRequestContext, origin: string, csrf: string, current: OwnerState) {
  return request.post(`${OWNER}/publish`, {
    headers: originHeaders(origin, csrf),
    data: { expectedRevision: current.draftRevision, expectedVersion: current.stateVersion },
  });
}

export function makePrivate(request: APIRequestContext, origin: string, csrf: string, current: OwnerState) {
  return request.post(`${OWNER}/make-private`, {
    headers: originHeaders(origin, csrf), data: { expectedVersion: current.stateVersion },
  });
}

export function newUpload(request: APIRequestContext, origin: string, csrf: string, image = greenWebp) {
  return request.post(`${OWNER}/assets`, {
    headers: { ...originHeaders(origin, csrf), 'Content-Type': 'image/webp' }, data: image,
  });
}

export async function upload(request: APIRequestContext, origin: string, csrf: string, image = greenWebp) {
  const response = await newUpload(request, origin, csrf, image);
  expect(response.status()).toBe(201);
  expectNoStore(response);
  return await response.json() as { id: string; width: number; height: number; bytes: number };
}

export function project(imageId?: string): PortfolioContent['projects'][number] {
  return {
    id: randomUUID(), slug: 'quiet-signal', title: 'Quiet Signal',
    summary: 'A patient wayfinding installation.', role: 'Lead designer', dates: '2024',
    technologies: ['TypeScript'], problem: 'Visitors needed an easier way to navigate the collection.',
    contribution: 'I developed a simpler mesh of typographic markers.',
    decisions: 'The prototype used a limited set of durable materials.', outcomes: 'People reached each room without a guide.',
    lessons: 'Test directions at the point where they are needed.',
    images: imageId ? [{ assetId: imageId, alt: 'Illustrative green sample' }] : [],
    liveUrl: '', sourceUrl: '', featured: true,
  };
}
