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
python3 champloo.py --raw folder/to/be/converted --lib converted/folder --serve
```

1. --raw : takes input for folder ~/Downloads/songs

2. --lib : stores converted folder ~Music/library

3. --serve : serves on port 8000

#### Future Use: (Stores path library after first run)

1. Import new downloads + start TV server: 

```bash
python3 champloo.py --raw ~/Downloads/ytdlp/songs --serve
```

2. Just start the TV server without importing:

```bash
python3 champloo.py --serve
```

3. Only rebuild library.json

```bash
python3 champloo.py
```

[AI Note- Intial version is generated with the help of AI.]