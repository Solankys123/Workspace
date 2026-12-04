import { useEffect, useId, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import type { PortfolioContent } from '../../shared/schema';
import { mediaLimits, type AssetKind } from '../../shared/media';
import { Icon } from '../portfolio/Icons';
import type { OwnerAsset } from './api';
import { imageChoices, type ImageScope } from './image-choices';
import './image-picker.css';

export interface AssetControls {
  assets: OwnerAsset[];
  uploading: boolean;
  busy: boolean;
  onUpload: (file: File, kind?: AssetKind) => Promise<OwnerAsset | undefined>;
}

export function AssetPreview({ asset, alt }: { asset: OwnerAsset; alt: string }) {
  const [failed, setFailed] = useState(false);
  return failed
    ? <span className="fv-image-unavailable">Preview unavailable</span>
    : <img src={`/media/${asset.id}`} alt={alt} width={asset.width} height={asset.height} onError={() => setFailed(true)} />;
}

const scopeCopy = {
  portrait: { name: 'Profile photos', hint: 'Your profile photo appears here. Other sections stay in their own image collections.', upload: 'Upload profile photo' },
  project: { name: 'This project', hint: 'Images belong to this project. Use the image order controls to move an existing gallery image to the cover.', upload: 'Upload an image' },
  certificate: { name: 'Certificates', hint: 'Only images used by your certificate cards appear here.', upload: 'Upload certificate image' },
  logo: { name: 'Company logos', hint: 'Choose a company logo from your experience section.', upload: 'Upload company logo' },
} as const;

export function ImagePicker({ label, assetId, setAssetId, media, draft, scope, excludedIds = [], alt = '', children }: {
  label: string;
  assetId?: string;
  setAssetId: (value: string | undefined) => void;
  media: AssetControls;
  draft: PortfolioContent;
  scope: ImageScope;
  excludedIds?: readonly string[];
  alt?: string;
  children?: ReactNode;
}) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const mounted = useRef(true);
  const uploadTicket = useRef(0);
  const fieldKey = `${scope.type}:${scope.type === 'project' ? scope.projectId : ''}:${assetId ?? ''}`;
  const latestFieldKey = useRef(fieldKey);
  const latestChange = useRef(setAssetId);
  latestFieldKey.current = fieldKey;
  latestChange.current = setAssetId;
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState<'related' | 'unused'>('related');
  const [uploadingHere, setUploadingHere] = useState(false);
  const kind = scope.type === 'logo' ? 'logo' : 'image';
  const logo = kind === 'logo';
  const copy = scopeCopy[scope.type];
  const choices = imageChoices(draft, media.assets, scope, assetId, excludedIds);
  const selected = choices.related.find(({ asset }) => asset.id === assetId);
  // Storage is shared even though the chooser only shows this field's collection.
  const storageFull = media.assets.filter((asset) => asset.kind === kind).length >= mediaLimits[kind].count;
  const visible = choices[source];

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; uploadTicket.current += 1; };
  }, []);

  useEffect(() => {
    const element = dialog.current;
    if (open && element && !element.open) element.showModal();
  }, [open]);

  function closeChooser() {
    const button = opener.current;
    const card = button?.closest('.fv-editor-card');
    const name = button?.getAttribute('aria-label');
    dialog.current?.close();
    setOpen(false);
    requestAnimationFrame(() => {
      if (button?.isConnected && button.getAttribute('aria-label') === name) button.focus();
      else if (card?.isConnected && name) {
        // Replacing a project image remounts its picker; return to the new control.
        const controls = Array.from(card.querySelectorAll<HTMLButtonElement>('button[aria-haspopup="dialog"]'));
        const sameSlot = controls.find((candidate) => candidate.getAttribute('aria-label') === name);
        // At the gallery limit the add control disappears; focus the last image.
        (sameSlot ?? controls.at(-1))?.focus();
      }
    });
  }

  // Undo, replacement, or changing the editor must not keep an old chooser open.
  useEffect(() => {
    dialog.current?.close();
    setOpen(false);
    setSource('related');
  }, [fieldKey]);

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const target = latestFieldKey.current;
    const ticket = ++uploadTicket.current;
    setUploadingHere(true);
    try {
      const asset = await media.onUpload(file, kind);
      // A completed upload stays in unused uploads if its field was removed.
      if (asset && mounted.current && ticket === uploadTicket.current && target === latestFieldKey.current) {
        latestChange.current(asset.id);
      }
    } finally {
      if (mounted.current) setUploadingHere(false);
    }
  }

  return <section className={`fv-image-editor fv-image-picker${logo ? ' fv-logo-editor' : ''}`} aria-labelledby={`${id}-label`} data-image-scope={scope.type}>
    <div className="fv-image-picker-heading"><strong id={`${id}-label`}>{label}</strong><span>{copy.name}</span></div>
    {selected ? <div className="fv-image-selection">
      <AssetPreview key={selected.asset.id} asset={selected.asset} alt={alt || selected.label} />
      <div><strong>{selected.label}</strong><span>{selected.asset.width} × {selected.asset.height}</span></div>
      <button className="fv-text-button" type="button" disabled={media.busy} aria-label={`${label}: remove ${logo ? 'logo' : 'image'}`} onClick={() => setAssetId(undefined)}>Remove</button>
    </div> : <p className="fv-image-placeholder">{assetId ? 'The selected image is unavailable. Choose a replacement or remove it.' : logo ? 'Add a logo for this experience.' : scope.type === 'certificate' ? 'Add a scan or photo of this certificate.' : scope.type === 'portrait' ? 'Add a photo that introduces you.' : 'Add an image for this project.'}</p>}
    {assetId && !selected && <button className="fv-text-button" type="button" disabled={media.busy} aria-label={`${label}: remove ${logo ? 'logo' : 'image'}`} onClick={() => setAssetId(undefined)}>Remove unavailable image</button>}
    <div className="fv-image-picker-actions">
      <label className="fv-upload fv-button fv-image-upload" aria-disabled={media.busy || storageFull}>
        <span>{uploadingHere ? 'Processing image…' : copy.upload}</span>
        <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" aria-label={copy.upload} onChange={upload} disabled={media.busy || storageFull} />
      </label>
      <button ref={opener} className="fv-button" type="button" aria-label={`${label}: choose uploaded image`} aria-haspopup="dialog" disabled={media.busy} onClick={() => { setSource('related'); setOpen(true); }}>Choose uploaded image</button>
    </div>
    {storageFull && <p className="fv-hint">{logo ? 'Logo' : 'Image'} storage is full. Remove an unused upload in Assets to make room for another.</p>}
    {children}
    <dialog ref={dialog} className="fv-image-dialog" aria-labelledby={`${id}-title`} aria-describedby={`${id}-help`}
      onCancel={(event) => { event.preventDefault(); closeChooser(); }}
      onClose={() => setOpen(false)}
      onClick={(event) => { if (event.target === event.currentTarget) closeChooser(); }}>
      {open && <>
        <header className="fv-image-dialog-heading">
          <div><p className="fv-eyebrow">Your uploads</p><h2 id={`${id}-title`}>Choose {label.toLowerCase()}</h2></div>
          <button className="fv-button fv-image-dialog-close" type="button" aria-label="Close image chooser" onClick={closeChooser}><Icon name="close" /></button>
        </header>
        <div className="fv-image-source" role="group" aria-label="Image collection">
          <button type="button" aria-pressed={source === 'related'} onClick={() => setSource('related')}>{copy.name} ({choices.related.length})</button>
          <button type="button" aria-pressed={source === 'unused'} onClick={() => setSource('unused')}>Unused uploads ({choices.unused.length})</button>
        </div>
        <div className="fv-image-dialog-body">
          <p id={`${id}-help`} className="fv-hint">{source === 'unused' ? 'These uploads are not attached anywhere in your current draft. Choose one by its preview to use it here.' : copy.hint}</p>
          {visible.length ? <ul className="fv-image-choice-grid" aria-label={source === 'unused' ? 'Unused uploaded images' : `${copy.name} images`}>
            {visible.map((choice) => <li key={choice.asset.id}>
              <button type="button" className="fv-image-choice" aria-label={`Use ${choice.label}`} aria-pressed={choice.asset.id === assetId} disabled={media.busy} onClick={() => { if (choice.asset.id !== assetId) setAssetId(choice.asset.id); closeChooser(); }}>
                <span className="fv-image-choice-preview"><AssetPreview asset={choice.asset} alt="" />{choice.asset.id === assetId && <span className="fv-image-selected-badge">Selected</span>}</span>
                <strong>{choice.label}</strong><span className="fv-image-choice-detail">{choice.description}</span>
              </button>
            </li>)}
          </ul> : <div className="fv-image-chooser-empty"><strong>{source === 'unused' ? 'No unused uploads' : 'No other images to choose here'}</strong><p>{source === 'unused' ? 'Your saved uploads are already attached to portfolio sections.' : choices.unused.length ? 'Open Unused uploads to choose a saved image, or upload a new one below.' : 'Upload a new image for this section. Images used elsewhere stay in their own collections.'}</p></div>}
        </div>
        <footer className="fv-image-dialog-footer"><button className="fv-button" type="button" onClick={closeChooser}>Cancel</button><button className="fv-button fv-image-upload" type="button" disabled={media.busy || storageFull} onClick={() => { closeChooser(); fileInput.current?.click(); }}>Upload a new {logo ? 'logo' : 'image'}</button></footer>
      </>}
    </dialog>
  </section>;
}
