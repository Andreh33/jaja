# Windows PowerShell 5.1. Create a new, owner-only test directory. Never modify
# permissions on the existing temp directory, project, or any unrelated path.
param([Parameter(Mandatory=$true)][ValidateSet("create","verify")][string]$Action)
$ErrorActionPreference = 'Stop'
$root = Get-Item -LiteralPath $env:LATECH_TEST_SQLITE_ROOT -Force
if ($root.Parent.FullName -ne (Get-Item -LiteralPath ([IO.Path]::GetTempPath())).FullName.TrimEnd('\') -or
    $root.Name -notmatch '^latech-test-sqlite-[A-Za-z0-9]{6}$' -or
    ($root.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
    throw 'Expected a fresh local SQLite test root.'
}
$path = Join-Path $root.FullName 'private'
$owner = [Security.Principal.WindowsIdentity]::GetCurrent().User
$rights = [Security.AccessControl.FileSystemRights]
if ($Action -eq 'create') {
    if (Test-Path -LiteralPath $path) { throw 'Private test directory already exists.' }
    $acl = [Security.AccessControl.DirectorySecurity]::new()
    $acl.SetAccessRuleProtection($true, $false)
    $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($owner, 'FullControl', 'ContainerInherit', 'None', 'Allow'))
    $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($owner, 'Read,Write,Delete', 'ObjectInherit', 'InheritOnly', 'Allow'))
    [IO.Directory]::CreateDirectory($path, $acl) | Out-Null
}
function Confirm-PrivateFixtureItem([IO.FileSystemInfo]$Item) {
    if ($Item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Reparse points are not test files.' }
    $current = $Item.GetAccessControl()
    $rules = $current.GetAccessRules($true, $true, [Security.Principal.SecurityIdentifier])
    $effective = 0
    foreach ($rule in $rules) {
        if ($rule.IdentityReference -ne $owner -or $rule.AccessControlType -ne 'Allow') {
            throw 'Unexpected trustee in private test backup.'
        }
        if (-not ($rule.PropagationFlags -band [Security.AccessControl.PropagationFlags]::InheritOnly)) {
            $effective = $effective -bor $rule.FileSystemRights
        }
    }
    if ($Item.PSIsContainer) {
        if ($effective -ne $rights::FullControl) { throw 'Test directory is not owner-only.' }
        foreach ($child in (Get-ChildItem -LiteralPath $Item.FullName -Force)) { Confirm-PrivateFixtureItem $child }
    } else {
        $expected = $rights::Read -bor $rights::Write -bor $rights::Delete -bor $rights::Synchronize
        if ($effective -ne $expected) { throw 'Backup file is not limited to owner read/write.' }
    }
}
Confirm-PrivateFixtureItem (Get-Item -LiteralPath $path -Force)
Write-Output 'owner-only'
