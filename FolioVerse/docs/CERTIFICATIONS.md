# Certificate cards

In Studio, open **About → Certifications** and choose **Add certification**. Only the certificate name is required. Add a JPEG, PNG or WebP image, an issuer, an issue date, or a public credential link when available. Leaving the link empty removes the link action from the published card.

Images use the existing local image preparation and upload flow. They are converted to WebP within the existing image budget (200 KiB per stored image, up to 1600 pixels on the longest edge). Certificate artwork is displayed with `object-fit: contain` so signatures and document edges remain visible. It shares the portfolio image allowance; this feature does not add a paid service or a second storage system.

Use the move controls to reorder cards. Existing text certifications have an **Add details** action, which converts the chosen name into a card. That conversion is one draft history operation, so **Undo** restores the original entry. It removes only the converted name from older certification fields; other skills and credentials remain intact.

## Compatibility

- Existing `certifications: string[]` remains accepted, as do older capability groups named “Certifications”, “Professional certifications”, or “Credentials”.
- The optional `credentials` field stores up to 12 rich cards: `id`, `name`, optional `issuer`, optional `issued`, optional `image: {assetId, alt}`, and optional `verificationUrl`.
- `portfolioCredentials(content)` combines rich cards and legacy names for display. Case-insensitive duplicate legacy names are omitted when a matching rich card exists.
- A normal save does not migrate legacy content. Existing resume imports remain compatible and preserve rich cards.
- All portfolio presentations, Recruiter View, and the generated resume include credential names and any supplied issuer/date. The resume uses a compact text layout for printing.
- No SQL migration is required. Credential data stays in the versioned portfolio JSON.

## Publication and image access

Certificate images participate in the same owner validation and draft/published image manifests as project images. A portfolio cannot attach another portfolio's image. Unpublished uploads are accessible only to the owner. Publishing makes only the images referenced by the visible published snapshot accessible.

Certificates belong to **About**. Hiding About and publishing removes its credentials and their otherwise unreferenced images from public access. The draft retains them for editing. Making the whole portfolio private revokes anonymous access through the normal neutral `404` response.

The optional credential link accepts only complete HTTP or HTTPS URLs without embedded credentials. The label **View credential** opens the supplied page; it does not assert that FolioVerse has verified the qualification.

## Image viewer

A certificate image opens in a native modal dialog with Zoom and Close controls. Escape closes it, and focus returns to the original image link. Without the script, the link still opens the original image in a new tab. The viewer is scoped to its certificate and does not change the project-image gallery.

## Focused checks

After building, run:

```sh
npm test -- tests/e2e/certifications.spec.ts
```

The tests cover legacy conversion and Undo/Redo, real Studio image upload, optional links, reordering, saved reload, public/recruiter/resume rendering, viewer controls and focus, narrow layouts, publication privacy, hidden About images, foreign-image rejection, unsafe URL rejection, and duplicate credential IDs.
