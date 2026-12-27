1. The input folder is expected to be a single album
    11. Work on validation to be done - that includes:
        111. Automatic search for seperate albums in inside folder
        112. Solos

2. The folder should only contain audio files.
    21. BUSTED - files other audio are filterd first.
    22. Assumes folder is non empty

    or we can add this code block in render queue

    ```js
    if (!state.tracks.length) {
        const empty = document.createElement('li');
        empty.className = 'queue-empty';
        empty.textContent = 'No audio files found';
        queue.appendChild(empty);
        return;
    }
    ```


3. The songs inside the Album/Folder must be indexed(01...n)

4. Currently Expected input format-
    Album_name/Songs + cover

    Expected- 
    champloo/...(just mix of every ablums, singles etc)

THE REAL GUIDE-

1. get(URL)

2. champloo.py

3. PATH A(No server)- Open the UI
   PATH B(Yes server) - Open the UI through server, do it with python

4. Please your EARS!!