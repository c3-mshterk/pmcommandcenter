-- Reload Cursor Window AppleScript
-- Simulates: Cmd+Shift+P → "reload window" → Enter
-- Requires: Accessibility permissions for Terminal/iTerm in System Settings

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
			
			-- Bring Cursor to front
			set frontmost of cursorProcess to true
			delay 0.5
			
			-- Open command palette: Cmd+Shift+P
			keystroke "p" using {command down, shift down}
			delay 0.5
			
			-- Type reload command
			keystroke "Developer: Reload Window"
			delay 0.5
			
			-- Press Enter (key code 36)
			key code 36
			delay 0.5
			
			log "Cursor reload triggered successfully"
		end tell
	on error errMsg number errNum
		if errNum is -1719 then
			error "Cursor application not found. Please open Cursor first."
		else if errNum is -10004 or errMsg contains "assistive" then
			error "Accessibility access denied. Grant permission: System Settings → Privacy & Security → Accessibility → enable Terminal"
		else
			error "Failed to reload Cursor: " & errMsg & " (error " & errNum & ")"
		end if
	end try
end run
