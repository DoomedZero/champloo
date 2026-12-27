## This is a guide to setup the champloo (preparing data for UI and also for directory sorting)

### champloo.py

- A no light python script that makes the unsorted songs folder into a library folder 
  with a predictable structure for UI works and overall ease of use

- It makes a folder structure like

  ```text
 root/
  ├──library/
  ├──album/
  |  ├──01_Artist - Title
  |  ├──02_...
  |  |  ...
  |  └──cover.jpg
  |
  |  ...
  |
  └──library.json  
  ```

- Run it with

```bash
python champloo.py path/to/your/folder
```

### Network Expansion

#### First Run

```bash
python3 path/to/champloo.py --raw folder/to/be/converted --lib converted/folder
```

1. --raw <path>: Scans an unorganized folder, organizes them, and updates library.json

2. --lib <path>: Sets your active Champloo library folder (remembers your choice in ~/.champloo_config.json)

3. --ui <path>: Sets where index.html lives (remembers your choice in ~/.champloo_config.json)

4. --no-serve: Organizes files and rebuilds library.json without starting the web server.

5. --no-browser: Starts the web server without auto-opening a tab on your laptop.

6. --port <number>: Changes the server port (default: 8000).

#### Future Use: (Stores path library after first run)

1. Import new downloads + start TV server: 

```bash
python3 path/to/champloo.py --raw path/to/raw
```

2. Just start the TV server without importing:

```bash
python3 path/to/champloo.py
```

3. Only rebuild library.json

```bash
python3 path/to/champloo.py --no-serve
```

[AI Note- Intial version is generated with the help of AI.]