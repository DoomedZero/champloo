## champloo

(champloo means to-mix, to-stir or "something mixed together")

- champloo is a music manager.
- it converts mixedup songs(*with required metadata in them) into albums,
- that you can play directly in a minimal Web UI
- and local network device with browser can access those music albums.

#### v1 SS

![Home Screen](src/img/V12.png)

![Album Playing](src/img/V12.png)

#### v2 SS

![Home Screen](src/img/F1.png)

![Album Playing](src/img/F2.png)

### Terra Reviewers:
- v1 and v2 are made back to back.
(pls verify which version are you checking, release have them seperated)
- Above decsription describes the overall product
- Please read the champloo.md to understand more about champloo 
(It's a must)
- Audio is limited to .m4a and covers to covers.jpg
(my benchmaxxed demo folder has audio in m4a, and if you have your own try yours-)
- If you have m4a files with metadata in them, please try them and give a feedback.
- AI was used to make champloo.py and later script fragments (In website- gemini)

### How to run? (v2)

**Windows:** download `champloo-windows.zip`, extract it, double-click `champloo.exe`.
If Windows warns you (the app is unsigned), click More info → Run anyway.

**Linux:** extract `champloo-linux.tar.gz`, open a terminal in that folder, run `./champloo`.

The demo opens in your browser. Close the terminal window to stop it.

### How to run? (v1)
- You must have python in your system, and the script runs with the standard library only.

- Get the release of champloo, as it's the most latest way to run it, but still...

### Linux  / MacOS (MacOS not tested)

1. Download and extract both archives into ~/Downloads (giving ~/Downloads/champloo and ~/Downloads/champloo-demo).

2. Run the isolated demo:

```bash
cd ~/Downloads
mkdir -p /tmp/champloo_demo_home
HOME=/tmp/champloo_demo_home python3 ./champloo/champloo.py \
  --raw ./champloo-demo \
  --lib /tmp/champloo_demo_lib \
  --port 8001
```

If you extract elsewhere, update the script path, --raw path, or --port (if 8001 is in use).
Linux/macOS shell assumed.

Cleanup after testing:
```bash
rm -rf /tmp/champloo_demo_home /tmp/champloo_demo_lib
```

### Windows

1. Make sure Python 3 is installed (verify with `py -3 --version` or `python --version`).
2. Download and extract both archives into `%USERPROFILE%\Downloads` (giving `champloo` and `champloo-demo` folders there).
(Make sure there is no wrapper folder which windows usually makes like `Downloads/champloo/chmaploo...`)
3. Run the isolated demo (PowerShell) with this single line command :

```powershell
Set-Location "$env:USERPROFILE\Downloads"; $env:USERPROFILE = "$env:TEMP\champloo_demo_home"; New-Item -ItemType Directory -Force -Path $env:USERPROFILE | Out-Null; python -u .\champloo\champloo.py --raw .\champloo-demo --lib "$env:TEMP\champloo_demo_lib" --port 8001
```
If you extract elsewhere, update the script path, --raw path, or --port (if 8001 is in use).

Cleanup after testing:

```powershell
Remove-Item -Recurse -Force "$env:TEMP\champloo_demo_home", "$env:TEMP\champloo_demo_lib"
```

### Flags which can be passed:

1. --raw <path>: Scans an unorganized folder, organizes them, and updates library.json

2. --lib <path>: Sets your active Champloo library folder (remembers your choice in ~/.champloo_config.json)
(defualts - ~/Music/library)

3. --ui <path>: Sets where index.html lives (remembers your choice in ~/.champloo_config.json)
(defualts - where chmaploo.py is stored, normally this project)

4. --no-serve: Organizes files and rebuilds library.json without starting the web server.

5. --no-browser: Starts the web server without auto-opening a tab on your laptop.

6. --port <number>: Changes the server port (default: 8000).

### Features
(Read champloo.md to learn more about the project)
- Converts music tracks with metadata into a format which can be used to play it in webUI
or just simply manage the folder with better "albums in root" configuration
- Opens a port to local network and enables streaming
- Directly opens UI that fits directly into champloo pipeline
- You can make your own UI too, and specify the location using flags
- #### **v2**
- auto next album
- single audio state across all albums.
- keyboard keys support
- better UI and SVG icons.

### Why/How I made it?
- I wanted to listen to music, my way, so I thought of a "thing" which gets me music
and sorts it and UI that shows it well and plays it well.
- The champloo.py is the core of project, as it enables, custom UIs and many more power
utilities with only standard library.
- I started with player and loal folder import then made champloo.py and wired it up with home screen.
and adpated champloo in player.

### Credits:
- see demo/CREDITS.txt