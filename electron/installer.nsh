!macro customInstall
  ; Fix Windows "This file does not have an app associated with it for performing this action" error:
  ; By default, electron-builder sets $launchLink = "$newStartMenuLink" (the .lnk shortcut file).
  ; On Windows 10/11, StdUtils::ExecShellAsUser calling ShellExecute with verb "open" on a .lnk file
  ; attempts a document association lookup rather than launching the link target, which throws an error.
  ; Setting $launchLink to $appExe ($INSTDIR\Cinema.exe) guarantees standard non-elevated user launch
  ; directly to the executable binary.
  StrCpy $launchLink "$appExe"
!macroend

!macro customUnInstall
  ; Only clean local user data on an actual uninstall — never wipe AppData when upgrading (--updated)
  ${ifNot} ${isUpdated}
    ${if} $installMode == "all"
      SetShellVarContext current
    ${endif}
    RMDir /r "$APPDATA\Cinema"
    RMDir /r "$LOCALAPPDATA\Cinema"
    RMDir /r "$LOCALAPPDATA\cinema-updater"
    RMDir /r "$TEMP\cinema-electron-dev-profile"
    ${if} $installMode == "all"
      SetShellVarContext all
    ${endif}
  ${endif}
!macroend


