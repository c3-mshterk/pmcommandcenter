-- C3 Package Resync AppleScript
-- This script automates the process of resyncing C3 AI local packages in Cursor
-- Requires: Accessibility permissions for Terminal in System Settings

on run
	try
		tell application "System Events"
			-- Find Cursor process
			set cursorRunning to false
			try
				set cursorProcess to process "Cursor"
				set cursorRunning to true
			on error
				try
					set cursorProcess to process "cursor"
					set cursorRunning to true
				end try
			end try
			
			if not cursorRunning then
				log "Cursor not running, attempting to launch..."
				do shell script "open -a Cursor"
				delay 2
				set cursorProcess to process "Cursor"
			end if
			
			set frontmost of cursorProcess to true
			delay 0.5
			
			-- Open command palette: Cmd+Shift+P
			keystroke "p" using {command down, shift down}
			delay 0.5
			
			-- Type resync command
			keystroke "resync"
			delay 0.5
			
			-- Press Enter
			key code 36
			delay 0.3
			
			log "C3 resync command triggered successfully"
		end tell
	on error errMsg number errNum
		if errNum is -1719 then
			error "Cursor application not found. Please open Cursor first."
		else if errNum is -10004 or errMsg contains "assistive" then
			error "Accessibility access denied. Grant permission: System Settings → Privacy & Security → Accessibility → enable Terminal"
		else
			error "Failed to resync packages: " & errMsg & " (error " & errNum & ")"
		end if
	end try
end run
