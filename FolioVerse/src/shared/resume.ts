export const maximumResumeBytes = 1024 * 1024;

export function resumeDownloadUrl(id: string) {
  return '/media/resume/' + encodeURIComponent(id);
}
