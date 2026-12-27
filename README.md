## champloo

(champloo means to-mix, to-stir or "something mixed together")

- champloo is a music manager.
- it converts mixedup songs(*with required metadata in them) into albums,
- that you can play directly in a minimal Web UI
- and local network device with browser can access those music albums.

![Home Screen](src/img/1.png)

![Album Playing](src/img/2.png)

### Terra Reviewers:
- Above decsription describes the overall product
- Please read the champloo.md to understand more about champloo 
(It's a must)
- Audio is limited to .m4a and covers to covers.jpg
(my benchmaxxed demo folder has audio in m4a, and if you have your own try yours-)
- If you have m4a files with metadata in them, please try them and give a feedback.
- AI was used to make champloo.py and later script fragments (In website- gemini)

### How to run?
- You must have python in your system, and the script runs with the standard library only.

- Get the release of champloo

- In terminal you can either run:

```bash
python3 path/to/champloo.py --raw folder/to/be/converted --lib converted/folder
```
to specify each location, or you can try: 

```bash
python3 champloo.py --raw folder/to/be/converted
```
by running the script from this project directory and expect the sorted folder to be in
defualt loation- ~/Music/library

- Flags which can be passed:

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

### Why/How I made it?
- I wanted to listen to music, my way, so I thought of a "thing" which gets me music
and sorts it and UI that shows it well and plays it well.
- The champloo.py is the core of project, as it enables, custom UIs and many more power
utilities with only standard library.
- I started with player and loal folder import then made champloo.py and wired it up with home screen.
and adpated champloo in player.