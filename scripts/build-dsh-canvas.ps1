# 构建「DSH 内嵌版」无界画布前端到 infinite-canvas/web/dist-dsh
# 用法：pwsh -File scripts\build-dsh-canvas.ps1
#
# 与普通 dist 的区别：
#   1) VITE_DSH_EMBEDDED=1 编译进 __WUJIE_DSH_BRIDGE__（DSH 侧 agent 读写画布的通道）
#   2) 不覆盖现有 dist/，现有 :3000 的画布不受影响
#   3) 构建后从 plugins/index.json 移除 canvas-assistant（DSH 是唯一 agent）

$ErrorActionPreference = "Stop"
$web = Join-Path (Split-Path -Parent $PSScriptRoot) "infinite-canvas\web"
if (-not (Test-Path $web)) { throw "找不到前端目录：$web" }

$env:VITE_DSH_EMBEDDED = "1"
$env:VITE_LOCAL_ONLY = "1"
$env:VITE_HIDE_EXPERIMENTAL = "1"

Push-Location $web
try {
    npx vite build --outDir dist-dsh --emptyOutDir
    if ($LASTEXITCODE -ne 0) { throw "vite build 失败（exit $LASTEXITCODE）" }

    $manifest = Join-Path $web "dist-dsh\plugins\index.json"
    $list = Get-Content $manifest -Raw -Encoding UTF8 | ConvertFrom-Json
    $kept = @($list | Where-Object { $_ -notmatch 'canvas-assistant' })
    ($kept | ConvertTo-Json -Compress) | Set-Content $manifest -Encoding UTF8 -NoNewline
    "plugins/index.json -> $($kept -join ', ')"
    "完成：$web\dist-dsh"
} finally {
    Pop-Location
}
