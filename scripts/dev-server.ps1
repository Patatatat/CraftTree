param(
  [int]$Port = 4173,
  [string]$BindHost = "127.0.0.1"
)

$ErrorActionPreference = "Stop"
$Root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$Prefix = "http://${BindHost}:${Port}/"

$MimeTypes = @{
  ".html"        = "text/html; charset=utf-8"
  ".htm"         = "text/html; charset=utf-8"
  ".css"         = "text/css; charset=utf-8"
  ".js"          = "application/javascript; charset=utf-8"
  ".mjs"         = "application/javascript; charset=utf-8"
  ".json"        = "application/json; charset=utf-8"
  ".webmanifest" = "application/manifest+json; charset=utf-8"
  ".svg"         = "image/svg+xml"
  ".png"         = "image/png"
  ".jpg"         = "image/jpeg"
  ".jpeg"        = "image/jpeg"
  ".ico"         = "image/x-icon"
  ".woff2"       = "font/woff2"
  ".txt"         = "text/plain; charset=utf-8"
  ".md"          = "text/markdown; charset=utf-8"
}

$Listener = New-Object System.Net.HttpListener
$Listener.Prefixes.Add($Prefix)
$Listener.Start()

Write-Host "CraftTree dev server listening at $Prefix (root: $Root)"
Write-Host "Press Ctrl+C to stop."

try {
  while ($Listener.IsListening) {
    $Context = $Listener.GetContext()
    $Request = $Context.Request
    $Response = $Context.Response

    try {
      $RawPath = $Request.Url.AbsolutePath
      $DecodedPath = [System.Uri]::UnescapeDataString($RawPath).TrimStart("/")
      if ([string]::IsNullOrWhiteSpace($DecodedPath)) {
        $DecodedPath = "index.html"
      }

      $RelativePath = $DecodedPath.Replace("/", [System.IO.Path]::DirectorySeparatorChar)
      $Candidate = [System.IO.Path]::GetFullPath((Join-Path $Root $RelativePath))

      if (-not $Candidate.StartsWith($Root, [System.StringComparison]::OrdinalIgnoreCase)) {
        $Response.StatusCode = 403
        $Bytes = [System.Text.Encoding]::UTF8.GetBytes("Forbidden")
        $Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
        continue
      }

      if ((Test-Path $Candidate -PathType Container)) {
        $Candidate = Join-Path $Candidate "index.html"
      }

      if (-not (Test-Path $Candidate -PathType Leaf)) {
        $Response.StatusCode = 404
        $Bytes = [System.Text.Encoding]::UTF8.GetBytes("Not Found")
        $Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
        continue
      }

      $Ext = [System.IO.Path]::GetExtension($Candidate).ToLowerInvariant()
      $ContentType = $MimeTypes[$Ext]
      if (-not $ContentType) {
        $ContentType = "application/octet-stream"
      }

      $Bytes = [System.IO.File]::ReadAllBytes($Candidate)
      $Response.ContentType = $ContentType
      $Response.ContentLength64 = $Bytes.Length
      $Response.AddHeader("Cache-Control", "no-store")
      $Response.AddHeader("X-Content-Type-Options", "nosniff")
      $Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
    } catch {
      $Response.StatusCode = 500
      $Bytes = [System.Text.Encoding]::UTF8.GetBytes("Internal Server Error")
      $Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
    } finally {
      $Response.OutputStream.Close()
    }
  }
} finally {
  $Listener.Stop()
  $Listener.Close()
}
