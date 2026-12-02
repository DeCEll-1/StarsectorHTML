Set-Location $PSScriptRoot

Clear-Content -Path "./meta.txt"

foreach ($dir in Get-ChildItem -Path "../public/GameSources/mods" -Directory) {
    
    Add-Content -Path ".\meta.txt" -Value $dir.FullName
}

Clear-Content -Path "./creation_date.txt"
Add-Content -Path "./creation_date.txt" -Value (Get-Date (Get-Date).ToUniversalTime() -Format 'o')

