$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
Add-Type -AssemblyName System.Windows.Forms
[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime] | Out-Null
[Windows.Storage.Streams.IRandomAccessStream,Windows.Storage.Streams,ContentType=WindowsRuntime] | Out-Null
[Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime] | Out-Null
[Windows.Graphics.Imaging.SoftwareBitmap,Windows.Graphics.Imaging,ContentType=WindowsRuntime] | Out-Null
[Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime] | Out-Null
[Windows.Media.Ocr.OcrResult,Windows.Foundation,ContentType=WindowsRuntime] | Out-Null
function Wait-OcrOperation($op, [Type]$resultType) {
 $method = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
 } | Select-Object -First 1
 $task = $method.MakeGenericMethod($resultType).Invoke($null,@($op))
 $task.GetAwaiter().GetResult()
}
try {
 $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
 if (!$engine) {throw 'Không có gói OCR tương thích trên máy.'}
 $picker = New-Object System.Windows.Forms.OpenFileDialog
 $picker.Filter = 'Ảnh|*.png;*.jpg;*.jpeg;*.bmp;*.tif;*.tiff'
 $picker.Multiselect = $true
 if ($picker.ShowDialog() -ne 'OK') {exit}
 foreach ($path in $picker.FileNames) {
  $file = Wait-OcrOperation ([Windows.Storage.StorageFile]::GetFileFromPathAsync($path)) ([Windows.Storage.StorageFile])
  $stream = Wait-OcrOperation ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
  try {
   $decoder = Wait-OcrOperation ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
   $bitmap = Wait-OcrOperation ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
   try {
    $result = Wait-OcrOperation ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
    $out = $path + '.ocr.txt'
    if (Test-Path -LiteralPath $out) {throw "Đã có tệp $out. Hãy đổi tên trước khi chạy lại."}
    [IO.File]::WriteAllLines($out,[string[]]@($result.Lines | ForEach-Object {$_.Text}),[Text.Encoding]::UTF8)
   } finally {$bitmap.Dispose()}
  } finally {$stream.Dispose()}
 }
 [Windows.Forms.MessageBox]::Show('Đã tạo tệp .ocr.txt cạnh ảnh. Chọn cả ảnh và tệp chữ khi nhập kho. Ngôn ngữ OCR: '+$engine.RecognizerLanguage.DisplayName)
} catch {[Windows.Forms.MessageBox]::Show($_.Exception.Message,'OCR')}
