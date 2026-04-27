-- C3 Notebook Runner AppleScript
-- This script automates restarting the kernel and running all cells for a Jupyter notebook in Cursor
-- Usage: osascript run-notebook.applescript "path/to/notebook.ipynb"
-- Requires: Accessibility permissions for Terminal in System Settings

on run argv
	try
		if (count of argv) < 1 then
			error "Usage: osascript run-notebook.applescript \"path/to/notebook.ipynb\""
		end if
		
		set notebookPath to item 1 of argv
		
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
			
			-- Open the notebook file using Command+P (Quick Open / Go to File)
			-- This searches files in the workspace
			keystroke "p" using {command down}
			delay 0.5
			
			-- Extract filename from path for better search matching
			set AppleScript's text item delimiters to "/"
			set pathItems to text items of notebookPath
			set notebookName to last item of pathItems
			set AppleScript's text item delimiters to ""
			
			-- Type the notebook filename (or partial path) to search
			keystroke notebookName
			delay 0.8
			key code 36 -- Enter to open the file
			delay 2 -- Wait for file to open and focus
			
			-- Restart kernel and run all cells in one command via command palette
			keystroke "p" using {command down, shift down}
			delay 0.8
			keystroke "Jupyter: Restart Kernel and Run All Cells"
			delay 0.8
			key code 36 -- Enter
			delay 1 -- Brief delay after starting execution
			
			log "Notebook run triggered successfully: " & notebookName
		end tell
	on error errMsg number errNum
		if errNum is -1719 then
			error "Cursor application not found. Please open Cursor first."
		else if errNum is -10004 or errMsg contains "assistive" then
			error "Accessibility access denied. Grant permission: System Settings → Privacy & Security → Accessibility → enable Terminal"
		else
			error "Failed to run notebook: " & errMsg & " (error " & errNum & ")"
		end if
	end try
end run
