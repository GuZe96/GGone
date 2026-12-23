// What Windows knows: installed programs, drives, last start of each program. And the start of an official uninstaller.
const { execFile, spawn } = require('child_process');
const fs = require('fs');

const SCRIPT = String.raw`$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = New-Object Text.UTF8Encoding $false
$soft = 'HKLM:\SOFTWARE', 'HKLM:\SOFTWARE\WOW6432Node'
$u = foreach ($r in $soft + 'HKCU:\SOFTWARE') { Get-ItemProperty "$r\Microsoft\Windows\CurrentVersion\Uninstall\*" | Where-Object UninstallString |
  ForEach-Object { @{ key = $_.PSChildName; name = [string]$_.DisplayName; dir = [string]$_.InstallLocation; run = [string]$_.UninstallString; icon = [string]$_.DisplayIcon } } }
$g = foreach ($r in $soft) { Get-ItemProperty "$r\GOG.com\Games\*" | ForEach-Object { @{ id = $_.PSChildName; name = [string]$_.gameName; dir = [string]$_.path; run = [string]$_.uninstallCommand; exe = [string]$_.exe; dlcOf = [string]$_.dependsOn } } }
$b = foreach ($r in $soft) { Get-ItemProperty "$r\Ubisoft\Launcher\Installs\*" | ForEach-Object { @{ id = $_.PSChildName; dir = [string]$_.InstallDir } } }
$s = foreach ($k in Get-ChildItem 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\UserAssist\*\Count') { foreach ($n in $k.GetValueNames()) {
  $v = $k.GetValue($n); if ($v -is [byte[]] -and $v.Length -ge 68) { $t = [BitConverter]::ToInt64($v, 60); if ($t -gt 0) { @{ name = $n; at = [math]::Floor($t / 10000 - 11644473600000) } } } } }
$d = [IO.DriveInfo]::GetDrives() | Where-Object { $_.DriveType -eq 'Fixed' -and $_.IsReady } | ForEach-Object { $_.Name }
@{ steam = [string](Get-ItemProperty 'HKCU:\Software\Valve\Steam').SteamPath; uninstall = @($u); gog = @($g); ubisoft = @($b); starts = @($s); drives = @($d) } | ConvertTo-Json -Compress -Depth 4
`;

const powershell = (script, env) => new Promise((resolve, reject) => {
  execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')],
    { windowsHide: true, maxBuffer: 64 * 1024 * 1024, env: { ...process.env, ...env } }, (e, out, err) => (e ? reject(Object.assign(e, { detail: String(err) })) : resolve(out)));
});

// UserAssist writes the paths in ROT13, with an id in place of the known folders
const KNOWN = { '{6D809377-6AF0-444B-8957-A3773F02200E}': process.env.ProgramFiles, '{7C5A40EF-A0FB-4BFC-874A-C0F2E0B9FA8E}': process.env['ProgramFiles(x86)'] };
const rot13 = (s) => s.replace(/[a-z]/gi, (c) => String.fromCharCode((c.charCodeAt(0) & 96) + ((c.charCodeAt(0) & 31) + 12) % 26 + 1));
const startPath = (s) => rot13(s).replace(/^\{[^}]+\}/, (id) => KNOWN[id] || id).toLowerCase();

async function readWindows() {
  const w = JSON.parse(await powershell(SCRIPT));
  w.starts = w.starts.map((s) => ({ file: startPath(s.name), at: s.at }));
  return w;
}

// "C:\a b\x.exe" -args, also without quotes → { exe, args }
function splitCommand(command) {
  const m = /^\s*"([^"]+)"\s*(.*)$/.exec(command) || /^\s*(.+?\.exe)(?:\s+(.*))?$/i.exec(command);
  return m && { exe: m[1], args: (m[2] || '').trim() };
}

// Same start as from the Windows settings (Start-Process also asks for administrator rights if needed)
async function runUninstaller(command) {
  const c = splitCommand(command);
  if (!c || !fs.existsSync(c.exe)) throw new Error(c ? c.exe : command);
  try {
    await powershell(`$ErrorActionPreference = 'Stop'; if ($env:GG_ARGS) { Start-Process -FilePath $env:GG_EXE -ArgumentList $env:GG_ARGS } else { Start-Process -FilePath $env:GG_EXE }`, { GG_EXE: c.exe, GG_ARGS: c.args });
  } catch { throw new Error(c.exe); }
}

// PowerShell that goes on after the app is closed. It must go through "start": a detached spawn does not start it.
// GG_RUN keeps cmd from interpreting the line twice
const runAfter = (script) => new Promise((resolve, reject) => {
  const c = spawn('cmd.exe', ['/d /v:on /s /c "start "GGone" /b !GG_RUN! & exit !errorlevel!"'],
    { stdio: 'ignore', windowsVerbatimArguments: true, env: { ...process.env, GG_RUN: `powershell -NoProfile -EncodedCommand ${Buffer.from(script, 'utf16le').toString('base64')}` } });
  c.once('error', reject);
  c.once('exit', (code) => (code ? reject(new Error(String(code))) : resolve()));
});

const openBin = () => { spawn('explorer.exe', ['shell:RecycleBinFolder'], { stdio: 'ignore' }).on('error', () => {}); };

module.exports = { openBin, runAfter, readWindows, runUninstaller, splitCommand, startPath };
