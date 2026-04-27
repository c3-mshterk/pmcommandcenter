#!/usr/bin/env node

/**
 * Remotion Video Scaffold Script
 * 
 * Sets up Remotion video infrastructure for C3 AI projects.
 * Works with or without an existing React app.
 * 
 * Usage:
 *   node scaffold.js --app-name "My App"                    # Auto-detect react/ or create standalone
 *   node scaffold.js --app-name "My App" --output-dir video # Custom output directory
 *   node scaffold.js --app-name "My App" --standalone       # Force standalone mode (no react/)
 *   node scaffold.js --check                                # Check if setup is complete
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Paths
const SKILL_DIR = path.resolve(__dirname, '..');
const REFERENCES_DIR = path.join(SKILL_DIR, 'references');
const ASSETS_DIR = path.join(SKILL_DIR, 'assets');

// Default configuration
const DEFAULT_CONFIG = {
	appName: 'My C3 App',
	outputDir: null, // Auto-detect
	standalone: false,
	skipInstall: false,
};

// ============================================
// UTILITY FUNCTIONS
// ============================================

function log(message, type = 'info') {
	const prefix = {
		info: '\x1b[36mℹ\x1b[0m',
		success: '\x1b[32m✓\x1b[0m',
		warning: '\x1b[33m⚠\x1b[0m',
		error: '\x1b[31m✗\x1b[0m',
	};
	console.log(`${prefix[type] || prefix.info} ${message}`);
}

function fileExists(filePath) {
	return fs.existsSync(filePath);
}

function ensureDir(dirPath) {
	if (!fs.existsSync(dirPath)) {
		fs.mkdirSync(dirPath, { recursive: true });
	}
}

function copyFile(src, dest) {
	ensureDir(path.dirname(dest));
	fs.copyFileSync(src, dest);
}

function copyDir(src, dest) {
	ensureDir(dest);
	const entries = fs.readdirSync(src, { withFileTypes: true });
	
	for (const entry of entries) {
		const srcPath = path.join(src, entry.name);
		const destPath = path.join(dest, entry.name);
		
		if (entry.isDirectory()) {
			copyDir(srcPath, destPath);
		} else {
			copyFile(srcPath, destPath);
		}
	}
}

function readFile(filePath) {
	return fs.readFileSync(filePath, 'utf-8');
}

function writeFile(filePath, content) {
	ensureDir(path.dirname(filePath));
	fs.writeFileSync(filePath, content);
}

function replaceInFile(filePath, replacements) {
	let content = readFile(filePath);
	for (const [search, replace] of Object.entries(replacements)) {
		content = content.replace(new RegExp(search, 'g'), replace);
	}
	writeFile(filePath, content);
}

// ============================================
// DETECTION FUNCTIONS
// ============================================

function detectReactApp(cwd) {
	const reactDir = path.join(cwd, 'react');
	const packageJson = path.join(reactDir, 'package.json');
	
	if (fileExists(packageJson)) {
		try {
			const pkg = JSON.parse(readFile(packageJson));
			const hasReact = pkg.dependencies?.react || pkg.devDependencies?.react;
			return hasReact ? reactDir : null;
		} catch {
			return null;
		}
	}
	return null;
}

function detectRemotion(targetDir) {
	const packageJson = path.join(targetDir, 'package.json');
	
	if (fileExists(packageJson)) {
		try {
			const pkg = JSON.parse(readFile(packageJson));
			return !!(pkg.dependencies?.remotion || pkg.devDependencies?.remotion);
		} catch {
			return false;
		}
	}
	return false;
}

// ============================================
// SCAFFOLD FUNCTIONS
// ============================================

function createStandalonePackageJson(targetDir, appName) {
	const baseName = appName.toLowerCase().replace(/\s+/g, '-');
	const packageJson = {
		name: baseName + '-video',
		version: '1.0.0',
		private: true,
		scripts: {
			'remotion:studio': 'remotion studio src/remotion/index.tsx',
			'remotion:render': `remotion render src/remotion/index.tsx AppDemo out/${baseName}.mp4`,
			'remotion:render:v': `node scripts/render-versioned.js --name ${baseName}`,
			'remotion:render:hq': `node scripts/render-versioned.js --name ${baseName} --quality 95`,
			'remotion:preview': 'remotion preview src/remotion/index.tsx',
		},
		dependencies: {
			react: '^18.2.0',
			'react-dom': '^18.2.0',
		},
		devDependencies: {
			remotion: '^4.0.0',
			'@remotion/cli': '^4.0.0',
			'@remotion/bundler': '^4.0.0',
			'@remotion/transitions': '^4.0.0',
			typescript: '^5.0.0',
			'@types/react': '^18.2.0',
			'@types/react-dom': '^18.2.0',
		},
	};
	
	writeFile(path.join(targetDir, 'package.json'), JSON.stringify(packageJson, null, 2));
}

function createTsConfig(targetDir) {
	const tsConfig = {
		compilerOptions: {
			target: 'ES2020',
			module: 'ESNext',
			moduleResolution: 'bundler',
			jsx: 'react-jsx',
			strict: true,
			esModuleInterop: true,
			skipLibCheck: true,
			forceConsistentCasingInFileNames: true,
			resolveJsonModule: true,
			declaration: true,
			declarationMap: true,
			noEmit: true,
		},
		include: ['src/**/*'],
		exclude: ['node_modules', 'out'],
	};
	
	writeFile(path.join(targetDir, 'tsconfig.json'), JSON.stringify(tsConfig, null, 2));
}

function addRemotionScripts(packageJsonPath, appName = 'video') {
	const pkg = JSON.parse(readFile(packageJsonPath));
	const baseName = appName.toLowerCase().replace(/\s+/g, '-');
	
	pkg.scripts = pkg.scripts || {};
	pkg.scripts['remotion:studio'] = 'remotion studio src/remotion/index.tsx';
	pkg.scripts['remotion:render'] = `remotion render src/remotion/index.tsx AppDemo out/${baseName}.mp4`;
	pkg.scripts['remotion:render:v'] = `node scripts/render-versioned.js --name ${baseName}`;
	pkg.scripts['remotion:render:hq'] = `node scripts/render-versioned.js --name ${baseName} --quality 95`;
	pkg.scripts['remotion:preview'] = 'remotion preview src/remotion/index.tsx';
	
	writeFile(packageJsonPath, JSON.stringify(pkg, null, 2));
}

function scaffoldRemotion(targetDir, appName, isStandalone) {
	const srcDir = path.join(targetDir, 'src', 'remotion');
	const publicDir = path.join(targetDir, 'public');
	
	log(`Setting up Remotion in ${targetDir}...`);
	
	// Create directory structure
	ensureDir(srcDir);
	ensureDir(path.join(srcDir, 'components'));
	ensureDir(path.join(srcDir, 'scenes', 'Act1_Intro'));
	ensureDir(path.join(srcDir, 'scenes', 'Act2_Features'));
	ensureDir(path.join(srcDir, 'scenes', 'Act3_Closing'));
	ensureDir(path.join(srcDir, 'theme'));
	ensureDir(path.join(srcDir, 'data'));
	ensureDir(path.join(publicDir, 'images'));
	ensureDir(path.join(publicDir, 'audio'));
	
	// Copy reference files
	log('Copying reference files...');
	
	// Core files
	copyFile(path.join(REFERENCES_DIR, 'index.tsx'), path.join(srcDir, 'index.tsx'));
	copyFile(path.join(REFERENCES_DIR, 'Root.tsx'), path.join(srcDir, 'Root.tsx'));
	copyFile(path.join(REFERENCES_DIR, 'AppDemoVideo.tsx'), path.join(srcDir, 'AppDemoVideo.tsx'));
	
	// Theme
	copyFile(path.join(REFERENCES_DIR, 'theme', 'lightTheme.ts'), path.join(srcDir, 'theme', 'lightTheme.ts'));
	copyFile(path.join(REFERENCES_DIR, 'theme', 'utils.ts'), path.join(srcDir, 'theme', 'utils.ts'));
	
	// Components
	copyDir(path.join(REFERENCES_DIR, 'components'), path.join(srcDir, 'components'));
	
	// Scenes
	copyDir(path.join(REFERENCES_DIR, 'scenes'), path.join(srcDir, 'scenes'));
	
	// Scenes.json template
	copyFile(path.join(REFERENCES_DIR, 'scenes.json'), path.join(srcDir, 'scenes.json'));
	
	// Copy assets
	log('Copying assets...');
	if (fileExists(path.join(ASSETS_DIR, 'c3-logo.png'))) {
		copyFile(path.join(ASSETS_DIR, 'c3-logo.png'), path.join(publicDir, 'images', 'c3-logo.png'));
	}
	if (fileExists(path.join(ASSETS_DIR, 'demo-music.mp3'))) {
		copyFile(path.join(ASSETS_DIR, 'demo-music.mp3'), path.join(publicDir, 'audio', 'demo-music.mp3'));
	}
	
	// Copy helper scripts
	log('Copying helper scripts...');
	const scriptsDir = path.join(targetDir, 'scripts');
	ensureDir(scriptsDir);
	copyFile(path.join(SKILL_DIR, 'scripts', 'render-versioned.js'), path.join(scriptsDir, 'render-versioned.js'));
	
	// Update app name in files
	log(`Updating app name to "${appName}"...`);
	const filesToUpdate = [
		path.join(srcDir, 'AppDemoVideo.tsx'),
		path.join(srcDir, 'scenes.json'),
	];
	
	for (const file of filesToUpdate) {
		if (fileExists(file)) {
			replaceInFile(file, {
				'My C3 App': appName,
				'my-app-demo': appName.toLowerCase().replace(/\s+/g, '-') + '-demo',
			});
		}
	}
	
	// Handle package.json
	const packageJsonPath = path.join(targetDir, 'package.json');
	
	if (isStandalone) {
		log('Creating standalone package.json...');
		createStandalonePackageJson(targetDir, appName);
		createTsConfig(targetDir);
	} else if (fileExists(packageJsonPath)) {
		log('Adding Remotion scripts to package.json...');
		addRemotionScripts(packageJsonPath, appName);
	}
	
	return srcDir;
}

function installDependencies(targetDir, skipInstall) {
	if (skipInstall) {
		log('Skipping dependency installation (--skip-install)', 'warning');
		return;
	}
	
	const packageJsonPath = path.join(targetDir, 'package.json');
	if (!fileExists(packageJsonPath)) {
		log('No package.json found, skipping install', 'warning');
		return;
	}
	
	// Check if remotion is already installed
	if (detectRemotion(targetDir)) {
		log('Remotion already installed, checking for updates...');
	}
	
	log('Installing Remotion dependencies...');
	
	try {
		// Detect package manager
		const hasYarnLock = fileExists(path.join(targetDir, 'yarn.lock'));
		const hasPnpmLock = fileExists(path.join(targetDir, 'pnpm-lock.yaml'));
		const hasBunLock = fileExists(path.join(targetDir, 'bun.lockb'));
		
		let installCmd;
		if (hasBunLock) {
			installCmd = 'bun add remotion @remotion/cli @remotion/bundler @remotion/transitions';
		} else if (hasPnpmLock) {
			installCmd = 'pnpm add remotion @remotion/cli @remotion/bundler @remotion/transitions';
		} else if (hasYarnLock) {
			installCmd = 'yarn add remotion @remotion/cli @remotion/bundler @remotion/transitions';
		} else {
			installCmd = 'npm install remotion @remotion/cli @remotion/bundler @remotion/transitions';
		}
		
		execSync(installCmd, { cwd: targetDir, stdio: 'inherit' });
		log('Dependencies installed successfully', 'success');
	} catch (error) {
		log(`Failed to install dependencies: ${error.message}`, 'error');
		log('Please run manually: npm install remotion @remotion/cli @remotion/bundler @remotion/transitions', 'warning');
	}
}

// ============================================
// CHECK FUNCTION
// ============================================

function checkSetup(cwd) {
	log('Checking Remotion setup...\n');
	
	const checks = [];
	
	// Check for react/ directory
	const reactDir = detectReactApp(cwd);
	if (reactDir) {
		checks.push({ name: 'React app detected', status: 'pass', path: reactDir });
		
		// Check for remotion in react/
		if (detectRemotion(reactDir)) {
			checks.push({ name: 'Remotion installed', status: 'pass' });
		} else {
			checks.push({ name: 'Remotion installed', status: 'fail', fix: 'Run: cd react && npm install remotion @remotion/cli @remotion/bundler @remotion/transitions' });
		}
		
		// Check for remotion source files
		const remotionDir = path.join(reactDir, 'src', 'remotion');
		if (fileExists(remotionDir)) {
			checks.push({ name: 'Remotion source files', status: 'pass', path: remotionDir });
		} else {
			checks.push({ name: 'Remotion source files', status: 'fail', fix: 'Run scaffold.js to create files' });
		}
		
		// Check for assets
		const logoPath = path.join(reactDir, 'public', 'images', 'c3-logo.png');
		const musicPath = path.join(reactDir, 'public', 'audio', 'demo-music.mp3');
		
		if (fileExists(logoPath)) {
			checks.push({ name: 'C3 logo asset', status: 'pass' });
		} else {
			checks.push({ name: 'C3 logo asset', status: 'fail', fix: `Copy from ${ASSETS_DIR}` });
		}
		
		if (fileExists(musicPath)) {
			checks.push({ name: 'Background music', status: 'pass' });
		} else {
			checks.push({ name: 'Background music', status: 'warn', fix: `Optional: Copy from ${ASSETS_DIR}` });
		}
	} else {
		checks.push({ name: 'React app detected', status: 'fail', fix: 'Run scaffold.js with --standalone to create a standalone video project' });
	}
	
	// Print results
	console.log('Setup Check Results:\n');
	for (const check of checks) {
		const icon = check.status === 'pass' ? '\x1b[32m✓\x1b[0m' : 
		             check.status === 'warn' ? '\x1b[33m⚠\x1b[0m' : '\x1b[31m✗\x1b[0m';
		console.log(`  ${icon} ${check.name}`);
		if (check.path) console.log(`      ${check.path}`);
		if (check.fix) console.log(`      Fix: ${check.fix}`);
	}
	
	const hasFailures = checks.some(c => c.status === 'fail');
	console.log('');
	
	if (hasFailures) {
		log('Setup incomplete. Run scaffold.js to fix.', 'warning');
		return false;
	} else {
		log('Setup complete! Run `npm run remotion:studio` to start.', 'success');
		return true;
	}
}

// ============================================
// ARGUMENT PARSING
// ============================================

function parseArgs() {
	const args = process.argv.slice(2);
	const options = { ...DEFAULT_CONFIG };
	
	for (let i = 0; i < args.length; i++) {
		const arg = args[i];
		const nextArg = args[i + 1];
		
		switch (arg) {
			case '--app-name':
			case '-n':
				options.appName = nextArg;
				i++;
				break;
			case '--output-dir':
			case '-o':
				options.outputDir = nextArg;
				i++;
				break;
			case '--standalone':
			case '-s':
				options.standalone = true;
				break;
			case '--skip-install':
				options.skipInstall = true;
				break;
			case '--check':
			case '-c':
				options.check = true;
				break;
			case '--help':
			case '-h':
				printHelp();
				process.exit(0);
		}
	}
	
	return options;
}

function printHelp() {
	console.log(`
Remotion Video Scaffold Script

Sets up Remotion video infrastructure for C3 AI projects.

Usage:
  node scaffold.js --app-name "My App"                    # Auto-detect mode
  node scaffold.js --app-name "My App" --output-dir video # Custom output
  node scaffold.js --app-name "My App" --standalone       # Force standalone
  node scaffold.js --check                                # Verify setup

Options:
  --app-name, -n     App name (shown in video title)
  --output-dir, -o   Output directory (default: auto-detect)
  --standalone, -s   Create standalone video project (no react/)
  --skip-install     Don't install npm dependencies
  --check, -c        Check if setup is complete
  --help, -h         Show this help

Modes:
  1. Integrated (default): If react/ exists, adds Remotion inside react/src/remotion/
  2. Standalone: Creates a new video/ directory with its own package.json

Examples:
  # Add to existing C3 React app
  node scaffold.js --app-name "Supply Chain Optimizer"

  # Create standalone video project (no existing React)
  node scaffold.js --app-name "My Demo" --standalone

  # Custom output directory
  node scaffold.js --app-name "My Demo" --output-dir ./video
`);
}

// ============================================
// MAIN
// ============================================

function main() {
	const cwd = process.cwd();
	const options = parseArgs();
	
	console.log('\n🎬 C3 AI Remotion Video Scaffold\n');
	
	// Check mode
	if (options.check) {
		checkSetup(cwd);
		return;
	}
	
	// Determine target directory
	let targetDir;
	let isStandalone = options.standalone;
	
	if (options.outputDir) {
		// Explicit output directory
		targetDir = path.resolve(cwd, options.outputDir);
		isStandalone = !detectReactApp(targetDir);
	} else if (options.standalone) {
		// Force standalone mode
		targetDir = path.join(cwd, 'video');
		isStandalone = true;
	} else {
		// Auto-detect
		const reactDir = detectReactApp(cwd);
		if (reactDir) {
			targetDir = reactDir;
			isStandalone = false;
			log(`Found React app at ${reactDir}`);
		} else {
			targetDir = path.join(cwd, 'video');
			isStandalone = true;
			log('No React app found, creating standalone video project');
		}
	}
	
	log(`Mode: ${isStandalone ? 'Standalone' : 'Integrated with React'}`);
	log(`Target: ${targetDir}`);
	log(`App Name: ${options.appName}\n`);
	
	// Scaffold
	const srcDir = scaffoldRemotion(targetDir, options.appName, isStandalone);
	
	// Install dependencies
	installDependencies(targetDir, options.skipInstall);
	
	// Print next steps
	console.log('\n' + '─'.repeat(50));
	log('Setup complete!', 'success');
	console.log('\nNext steps:\n');
	
	const relativeTarget = path.relative(cwd, targetDir);
	const cdCmd = relativeTarget ? `cd ${relativeTarget} && ` : '';
	
	console.log(`  1. ${cdCmd}npm run remotion:studio`);
	console.log('     Opens Remotion Studio to preview your video\n');
	console.log('  2. Edit src/remotion/AppDemoVideo.tsx');
	console.log('     Customize scenes and timing\n');
	console.log('  3. (Optional) Generate voiceovers:');
	console.log(`     node ${path.relative(cwd, path.join(SKILL_DIR, 'scripts', 'generate.js'))} --scenes ${path.relative(cwd, path.join(srcDir, 'scenes.json'))} --output-dir ${path.relative(cwd, path.join(targetDir, 'public', 'audio', 'demo'))}`);
	console.log('\n  4. Render final video:');
	console.log(`     ${cdCmd}npm run remotion:render\n`);
	
	console.log('📚 Documentation: See SKILL.md for detailed patterns and examples\n');
}

main();
