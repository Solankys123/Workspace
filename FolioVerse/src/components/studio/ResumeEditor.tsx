import type { PortfolioContent } from "../../shared/schema";
import { resumeDownloadUrl } from "../../shared/resume";
import { Check } from "./EditorFields";

type ResumePdf = PortfolioContent["resumePdf"];

export default function ResumeEditor({ file, busy, onUpload, onChange }: {
  file: ResumePdf;
  busy: boolean;
  onUpload: (file: File) => Promise<void>;
  onChange: (file: ResumePdf) => void;
}) {
  return <div className="fv-resume-editor">
    <section>
      <h3>Portfolio resume</h3>
      <p>This printable résumé updates from your portfolio. Save your draft to review the current version.</p>
      <a className="fv-button" href="/studio/preview/resume" target="_blank" rel="noopener noreferrer">Preview portfolio resume</a>
    </section>
    <section>
      <h3>Uploaded resume</h3>
      <p>Choose a PDF up to 1 MiB. Each new PDF starts private.</p>
      <label className="fv-upload fv-button">
        <span>{file ? "Replace résumé PDF" : "Upload résumé PDF"}</span>
        <input type="file" accept="application/pdf,.pdf" disabled={busy} onChange={(event) => {
          const selection = event.target.files?.[0];
          event.target.value = "";
          if (selection) void onUpload(selection);
        }} />
      </label>
      {file && <>
        <div className="fv-actions">
          <a className="fv-header-link" href={resumeDownloadUrl(file.id)} download>Download uploaded PDF</a>
          <button className="fv-text-button" type="button" disabled={busy} onClick={() => onChange(undefined)}>Remove from draft</button>
        </div>
        <Check checked={file.share} onChange={(share) => onChange({ ...file, share })}>Include this PDF when I publish</Check>
        <p className="fv-hint">Changes to this option and removals take effect for visitors after you publish again. Making the portfolio private stops access immediately.</p>
      </>}
    </section>
  </div>;
}
