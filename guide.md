1. The input folder is expected to be a single album
    11. Work on validation - that includes:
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
    13. 02 comes before 10 using localeComparison sort

4. Click a button and spam space!!