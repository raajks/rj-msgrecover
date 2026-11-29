Add-Type -AssemblyName System.Drawing

$projectRoot = "C:\xampp\htdocs\Project\rj-msgrecover"
$srcPath = Join-Path $projectRoot "RJ MsgRecover Neon Logo.png"

if (-not (Test-Path $srcPath)) {
    Write-Error "Source logo not found at $srcPath"
    exit 1
}

$srcImg = [System.Drawing.Image]::FromFile($srcPath)

function Resize-And-Save {
    param(
        [System.Drawing.Image]$img,
        [int]$targetWidth,
        [int]$targetHeight,
        [string]$destPath,
        [double]$scaleRatio = 1.0,
        [System.Drawing.Color]$bgColor = [System.Drawing.Color]::FromArgb(0, 0, 0, 0)
    )

    $parentDir = [System.IO.Path]::GetDirectoryName($destPath)
    if (-not (Test-Path $parentDir)) {
        [System.IO.Directory]::CreateDirectory($parentDir) | Out-Null
    }

    $bmp = New-Object System.Drawing.Bitmap($targetWidth, $targetHeight, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

    # Fill background if specified
    if ($bgColor.A -gt 0) {
        $brush = New-Object System.Drawing.SolidBrush($bgColor)
        $g.FillRectangle($brush, 0, 0, $targetWidth, $targetHeight)
        $brush.Dispose()
    }

    # Draw scaled image centered
    $drawW = [int]($targetWidth * $scaleRatio)
    $drawH = [int]($targetHeight * $scaleRatio)
    $drawX = [int](($targetWidth - $drawW) / 2)
    $drawY = [int](($targetHeight - $drawH) / 2)

    $g.DrawImage($img, $drawX, $drawY, $drawW, $drawH)
    $bmp.Save($destPath, [System.Drawing.Imaging.ImageFormat]::Png)

    $g.Dispose()
    $bmp.Dispose()
    Write-Output "Saved: $destPath ($($targetWidth)x$($targetHeight))"
}

# Dark theme background color #101116
$darkBg = [System.Drawing.Color]::FromArgb(255, 16, 17, 22)
$transparent = [System.Drawing.Color]::FromArgb(0, 0, 0, 0)

Write-Output "=== 1. Generating Expo Assets ==="
# Expo root assets
Resize-And-Save -img $srcImg -targetWidth 1024 -targetHeight 1024 -destPath "$projectRoot\apps\mobile\assets\icon.png" -scaleRatio 1.0 -bgColor $darkBg
Resize-And-Save -img $srcImg -targetWidth 1024 -targetHeight 1024 -destPath "$projectRoot\apps\mobile\assets\adaptive-icon.png" -scaleRatio 0.72 -bgColor $transparent
Resize-And-Save -img $srcImg -targetWidth 1024 -targetHeight 1024 -destPath "$projectRoot\apps\mobile\assets\logo.png" -scaleRatio 1.0 -bgColor $darkBg
Resize-And-Save -img $srcImg -targetWidth 192 -targetHeight 192 -destPath "$projectRoot\apps\mobile\assets\favicon.png" -scaleRatio 1.0 -bgColor $darkBg

# Full splash screen (1242x2436, logo centered ~600px)
$splashBmp = New-Object System.Drawing.Bitmap(1242, 2436, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$splashG = [System.Drawing.Graphics]::FromImage($splashBmp)
$splashG.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$splashG.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$splashBrush = New-Object System.Drawing.SolidBrush($darkBg)
$splashG.FillRectangle($splashBrush, 0, 0, 1242, 2436)
$splashBrush.Dispose()

$logoSize = 640
$logoX = [int]((1242 - $logoSize) / 2)
$logoY = [int]((2436 - $logoSize) / 2) - 80
$splashG.DrawImage($srcImg, $logoX, $logoY, $logoSize, $logoSize)
$splashBmp.Save("$projectRoot\apps\mobile\assets\splash.png", [System.Drawing.Imaging.ImageFormat]::Png)
$splashG.Dispose()
$splashBmp.Dispose()
Write-Output "Saved: $projectRoot\apps\mobile\assets\splash.png (1242x2436)"

Write-Output "=== 2. Generating Android Native Mipmaps ==="
$androidRes = "$projectRoot\apps\mobile\android\app\src\main\res"

$densities = @(
    @{ Name = "mdpi"; IconSize = 48; ForegroundSize = 108; SplashSize = 200 },
    @{ Name = "hdpi"; IconSize = 72; ForegroundSize = 162; SplashSize = 300 },
    @{ Name = "xhdpi"; IconSize = 96; ForegroundSize = 216; SplashSize = 400 },
    @{ Name = "xxhdpi"; IconSize = 144; ForegroundSize = 324; SplashSize = 600 },
    @{ Name = "xxxhdpi"; IconSize = 192; ForegroundSize = 432; SplashSize = 800 }
)

foreach ($d in $densities) {
    $mipmapDir = Join-Path $androidRes "mipmap-$($d.Name)"
    $drawableDir = Join-Path $androidRes "drawable-$($d.Name)"

    # Remove any existing .webp versions to avoid AAPT conflict
    Remove-Item (Join-Path $mipmapDir "ic_launcher*.webp") -Force -ErrorAction SilentlyContinue
    Remove-Item (Join-Path $drawableDir "splashscreen_logo.webp") -Force -ErrorAction SilentlyContinue

    # ic_launcher.png
    Resize-And-Save -img $srcImg -targetWidth $d.IconSize -targetHeight $d.IconSize -destPath (Join-Path $mipmapDir "ic_launcher.png") -scaleRatio 1.0 -bgColor $darkBg

    # ic_launcher_round.png
    Resize-And-Save -img $srcImg -targetWidth $d.IconSize -targetHeight $d.IconSize -destPath (Join-Path $mipmapDir "ic_launcher_round.png") -scaleRatio 1.0 -bgColor $darkBg

    # ic_launcher_foreground.png (inner 72% safe-zone)
    Resize-And-Save -img $srcImg -targetWidth $d.ForegroundSize -targetHeight $d.ForegroundSize -destPath (Join-Path $mipmapDir "ic_launcher_foreground.png") -scaleRatio 0.72 -bgColor $transparent

    # splashscreen_logo.png
    Resize-And-Save -img $srcImg -targetWidth $d.SplashSize -targetHeight $d.SplashSize -destPath (Join-Path $drawableDir "splashscreen_logo.png") -scaleRatio 1.0 -bgColor $transparent
}

$srcImg.Dispose()
Write-Output "=== All icons and splash assets successfully generated! ==="
