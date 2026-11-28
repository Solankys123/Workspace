# FolioVerse Immersive Edition

Immersive adds a procedural WebGL opening, project exhibition, conceptual workflows, career timeline, and skill-to-project navigation. Recruiter view displays the same published content as a simpler, mostly static document. Classic remains available through the presentation selector. See all three views at `/demo/immersive/`, `/demo/recruiter/`, and `/demo/`.

## Existing portfolios

Profiles without presentation settings continue to open in Classic. The visitor’s view switch is a URL choice and does not edit the profile. To opt in as an owner, open Studio → Layout → Portfolio theme and select **Immersive Edition**. Set an accent palette, animation intensity, exhibition or gallery layout, and whether Recruiter is the default view. Use **Preview presentation** to compare views. Save the draft and use the owner preview to review it. Publishing is a separate action through the existing owner workflow.

Set workflow stages in Studio → Projects. A workflow is shown only when stages are configured. Matchable skills use case-insensitive exact names from project technology lists, with no inferred associations. Add credentials in Studio → About. Previously imported capability groups named Certifications or Credentials are also recognized by Immersive, Recruiter, and the printable résumé. Keep contact disclosure under Studio → Contact.

Presentation, certifications, and workflow stages are optional fields in the existing version-1 snapshot. Existing sessions, images, public snapshots, and visibility use their original authorisation paths. The résumé upload adds one D1 table through an additive migration. Older application builds may reject saves containing the new fields, so keep the workspace on a V2-capable build after saving V2 settings.

## Resume options

The top Resume link opens the portfolio-generated résumé and the uploaded PDF option. Studio → Resume accepts PDF files up to 1 MiB. Each new upload is private. To offer a PDF to visitors, enable **Include this PDF when I publish**, save the draft, and publish. Replacing a PDF keeps the previous published version available until you publish a replacement or make the portfolio private.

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

In the same browser where you already use Studio, open `http://127.0.0.1:4321/studio/preview?view=immersive`. Restore with your existing recovery key at `/recover` if the browser session has expired. This URL lets you review the Immersive view before changing the saved theme.

## Motion and fallback

The canvas is loaded only when the opening artwork is in view on a suitable device. Pointer response is limited to full motion and mouse input. The canvas pauses off-screen or while the document is hidden. The CSS orbital composition stays available with WebGL disabled, a lost context, animation off, reduced motion, narrow/coarse-pointer displays, or low reported CPU capacity. HTML remains readable without JavaScript, and workflows and view navigation retain their native controls.
