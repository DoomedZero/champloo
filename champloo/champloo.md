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

[AI Note- Intial version is generated with the help of AI.]