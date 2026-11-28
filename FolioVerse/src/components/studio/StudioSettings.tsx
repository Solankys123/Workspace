import { useState, type ChangeEvent } from "react";
import { assetIds, type PortfolioContent } from "../../shared/schema";
import { mediaLimits } from "../../shared/media";
import type { OwnerAsset, OwnerPortfolio } from "./api";
import { Field } from "./EditorFields";
import { AssetPreview } from "./Editors";

export function Assets({
  assets,
  draft,
  busy,
  onUpload,
  onDelete,
}: {
  assets: OwnerAsset[];
  draft: PortfolioContent;
  busy: boolean;
  onUpload: (file: File) => Promise<OwnerAsset | undefined>;
  onDelete: (id: string) => void;
}) {
  const used = new Set(assetIds(draft));
  const images = assets.filter(({ kind }) => kind === "image");
  const logos = assets.filter(({ kind }) => kind === "logo");
  const upload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void onUpload(file);
  };

  return (
    <>
      <p>Upload JPEG, PNG, or WebP images. Studio resizes them for the web before uploading.</p>
      <p className="fv-hint">{images.length} of {mediaLimits.image.count} images and {logos.length} of {mediaLimits.logo.count} company logos stored. Each limit includes one slot for replacement. Media used in a saved draft or published version stays available until that version is updated.</p>
      <label className="fv-upload fv-button">
        <span>Upload an image</span>
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} disabled={busy || images.length >= mediaLimits.image.count} />
      </label>
      {!!assets.length && <ul className="fv-asset-list">
        {[...images, ...logos].map((asset, index) => {
          const label = asset.kind === "logo" ? `Logo ${index - images.length + 1}` : `Image ${index + 1}`;
          return (
            <li key={asset.id}>
              <AssetPreview asset={asset} alt="" />
              <div><strong>{label}</strong><span>{asset.width} × {asset.height} · {Math.ceil(asset.bytes / 1024)} KiB</span></div>
              <button type="button" className="fv-button" disabled={busy || used.has(asset.id)} aria-label={`Delete ${label.toLowerCase()}`} onClick={() => onDelete(asset.id)}>Delete</button>
            </li>
          );
        })}
      </ul>}
    </>
  );
}

export type OwnershipAction = "rotate-key" | "sign-out" | "sign-out-all" | "delete";

export function Ownership({
  portfolio,
  busy,
  onAction,
}: {
  portfolio: OwnerPortfolio;
  busy: boolean;
  onAction: (action: OwnershipAction, confirmSlug?: string) => void;
}) {
  const [confirmSlug, setConfirmSlug] = useState("");
  return (
    <div className="fv-ownership">
      <section>
        <h3>Recovery key</h3>
        <p>Creating a new key invalidates your old key and signs out all other browsers. This browser stays signed in.</p>
        <button type="button" className="fv-button" disabled={busy} onClick={() => onAction("rotate-key")}>Rotate recovery key</button>
      </section>
      <section>
        <h3>Sessions</h3>
        <p>You’ll need a saved key to sign back in. Signing out leaves the recovery key active.</p>
        <div className="fv-actions">
          <button type="button" className="fv-button" disabled={busy} onClick={() => onAction("sign-out")}>Sign out</button>
          <button type="button" className="fv-button" disabled={busy} onClick={() => onAction("sign-out-all")}>Sign out all devices</button>
        </div>
      </section>
      <section className="fv-danger">
        <h3>Delete portfolio</h3>
        <p>This permanently removes this portfolio, its drafts, and its images. Type <strong>{portfolio.slug}</strong> to confirm.</p>
        <Field label="Confirm portfolio slug" value={confirmSlug} onChange={setConfirmSlug} maxLength={32} />
        <button type="button" className="fv-button fv-delete" disabled={busy || confirmSlug !== portfolio.slug} onClick={() => onAction("delete", confirmSlug)}>Delete portfolio</button>
      </section>
    </div>
  );
}
