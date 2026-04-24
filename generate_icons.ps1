param (
    [string]$SourceImage,
    [string]$ResDir
)

Add-Type -AssemblyName System.Drawing

$sizes = @{
    'mipmap-mdpi' = 48
    'mipmap-hdpi' = 72
    'mipmap-xhdpi' = 96
    'mipmap-xxhdpi' = 144
    'mipmap-xxxhdpi' = 192
}

$bmp = [System.Drawing.Image]::FromFile($SourceImage)

foreach ($folder in $sizes.Keys) {
    $size = $sizes[$folder]
    $folderPath = Join-Path $ResDir $folder
    if (-not (Test-Path $folderPath)) {
        New-Item -ItemType Directory -Path $folderPath | Out-Null
    }

    $newBmp = New-Object System.Drawing.Bitmap($size, $size)
    $graphics = [System.Drawing.Graphics]::FromImage($newBmp)
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.DrawImage($bmp, 0, 0, $size, $size)
    
    $outPath1 = Join-Path $folderPath "ic_launcher.png"
    $outPath2 = Join-Path $folderPath "ic_launcher_round.png"
    
    $newBmp.Save($outPath1, [System.Drawing.Imaging.ImageFormat]::Png)
    $newBmp.Save($outPath2, [System.Drawing.Imaging.ImageFormat]::Png)
    
    $graphics.Dispose()
    $newBmp.Dispose()
    Write-Host "Created icons for $folder ($size x $size)"
}

$bmp.Dispose()
