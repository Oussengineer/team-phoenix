# =====================================================================
# Team Phoenix - One-Click Deploy to GitHub
# Usage: .\deploy.ps1
# You will be asked for your GitHub username.
# When Git prompts for a password, paste a Personal Access Token:
#   https://github.com/settings/tokens  (create one with "repo" scope)
# =====================================================================

Write-Host ""
Write-Host "  TEAM PHOENIX - Deploy to GitHub" -ForegroundColor Red
Write-Host "  ==============================" -ForegroundColor DarkRed
Write-Host ""

# Ask for GitHub username
$username = Read-Host "Enter your GitHub username"
if ([string]::IsNullOrWhiteSpace($username)) {
    Write-Host "No username entered. Exiting." -ForegroundColor Yellow
    exit
}

$repoName = "team-phoenix"
$remoteUrl = "https://github.com/$username/$repoName.git"

Write-Host ""
Write-Host "IMPORTANT: Create the repo first (public, no README):" -ForegroundColor Yellow
Write-Host "  https://github.com/new" -ForegroundColor Cyan
Write-Host "  Name it: $repoName" -ForegroundColor Cyan
Write-Host ""
Read-Host "Press Enter once the repository exists on GitHub..."

# Remove old remote if present
git remote remove origin 2>$null

# Set remote
git remote add origin $remoteUrl
git branch -M main

Write-Host ""
Write-Host "Pushing to GitHub..." -ForegroundColor Yellow
Write-Host "If prompted for a password, paste a Personal Access Token." -ForegroundColor DarkGray
Write-Host "Create one here: https://github.com/settings/tokens" -ForegroundColor DarkGray
Write-Host ""

git push -u origin main

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "SUCCESS! Your code is on GitHub." -ForegroundColor Green
    Write-Host ""
    Write-Host "FINAL STEP - Turn on GitHub Pages:" -ForegroundColor Yellow
    Write-Host "  1. Open: https://github.com/$username/$repoName/settings/pages" -ForegroundColor Cyan
    Write-Host "  2. Branch: select 'main' -> Save" -ForegroundColor Cyan
    Write-Host "  3. Wait ~1 minute" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Your site will be live at:" -ForegroundColor Green
    Write-Host "  https://$username.github.io/$repoName/" -ForegroundColor Green
    Write-Host ""
} else {
    Write-Host ""
    Write-Host "Push failed. Common fixes:" -ForegroundColor Red
    Write-Host "  - Make sure the repo 'team-phoenix' exists on GitHub (public)." -ForegroundColor Yellow
    Write-Host "  - Use a Personal Access Token as the password, not your GitHub password." -ForegroundColor Yellow
    Write-Host "  - Check your username is correct." -ForegroundColor Yellow
    Write-Host ""
}
