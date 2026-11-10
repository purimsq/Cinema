!macro customUnInstall
  ; Completely clean all local user data, cache, indexedDB and session stores on uninstall
  RMDir /r "$APPDATA\Cinema"
  RMDir /r "$LOCALAPPDATA\Cinema"
  RMDir /r "$LOCALAPPDATA\cinema-updater"
  RMDir /r "$TEMP\cinema-electron-dev-profile"
!macroend

