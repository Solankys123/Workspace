# FolioVerse Immersive Edition

Immersive adds a procedural WebGL opening, project exhibition, conceptual workflows, career timeline, and skill-to-project navigation. Recruiter View presents the same published content in a career-first layout. Classic and Immersive are owner-selectable themes. The demos are available at `/demo/immersive/`, `/demo/recruiter/`, and `/demo/`.

## Existing portfolios

Public visitors can switch between **Portfolio**, which uses the owner’s published theme, and **Recruiter View**. Profiles without a published theme use Classic. To change the main theme, sign in to Studio → Layout → Portfolio theme. Choose **Classic** or **Immersive Edition**, then set any palette, animation, or project layout preferences. **Preview presentation** compares views privately. Choose **Use this as my portfolio theme** to apply a theme from the preview. Save the draft and publish to update the public portfolio.

Set workflow stages in Studio → Projects. A workflow is shown only when stages are configured. Matchable skills use case-insensitive exact names from project technology lists, with no inferred associations. Add credentials in Studio → About. Previously imported capability groups named Certifications or Credentials are also recognized by Immersive, Recruiter, and the printable résumé. Keep contact disclosure under Studio → Contact.

Presentation, certifications, and workflow stages are optional fields in the existing version-1 snapshot. Existing sessions, images, public snapshots, and visibility use their original authorisation paths. The résumé upload adds one D1 table through an additive migration. Older application builds may reject saves containing the new fields, so keep the workspace on a V2-capable build after saving V2 settings.

## Resume options

The top Resume link opens the portfolio-generated résumé and the uploaded PDF option. Studio → Resume accepts PDF files up to 1 MiB. Each new upload is private. To offer a PDF to visitors, enable **Include this PDF when I publish**, save the draft, and publish. Replacing a PDF keeps the previous published version available until you publish a replacement or make the portfolio private.

The generated résumé has a separate document layout. **Print / Save as PDF** switches to the A4 print stylesheet and leaves the editing and navigation controls off the printed page.

## Update an existing Windows checkout

Stop any running FolioVerse development server before updating. These commands switch only when tracked or untracked working files are clean. The ignored local D1 state stays in `.wrangler/state`.

```powershell
Set-Location -LiteralPath (Join-Path $env:USERPROFILE 'Workspace\FolioVerse')
$Pending = git status --porcelain
if ($LASTEXITCODE -ne 0 -or $Pending) { throw 'Save or commit your local source changes before switching branches.' }
git fetch origin
if ($LASTEXITCODE -ne 0) { throw 'Git fetch failed.' }
git show-ref --verify --quiet refs/heads/feature/folioverse-immersive-v2
if ($LASTEXITCODE -eq 0) {
    git switch feature/folioverse-immersive-v2
} else {
    git switch --track -c feature/folioverse-immersive-v2 origin/feature/folioverse-immersive-v2
}
if ($LASTEXITCODE -ne 0) { throw 'Branch switch failed.' }
git merge --ff-only origin/feature/folioverse-immersive-v2
if ($LASTEXITCODE -ne 0) { throw 'Fast-forward update could not be applied.' }
npm.cmd ci --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed.' }
npm.cmd run db:migrate
if ($LASTEXITCODE -ne 0) { throw 'Local D1 migration failed.' }
npm.cmd run dev
```

In the same browser where you already use Studio, open `http://127.0.0.1:4321/studio/preview` to see your saved theme. Use the presentation switcher to compare other views and **View saved theme** to return. Restore with your existing recovery key at `/recover` if the browser session has expired.

## Motion and fallback

The canvas is loaded only when the opening artwork is in view on a suitable device. Pointer response is limited to full motion and mouse input. The canvas pauses off-screen or while the document is hidden. The CSS orbital composition stays available with WebGL disabled, a lost context, animation off, reduced motion, narrow/coarse-pointer displays, or low reported CPU capacity. HTML remains readable without JavaScript, and workflows and view navigation retain their native controls.
