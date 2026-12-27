1. The folder should only contain audio files.
    21. BUSTED - files other than audio and cover.jpg are filterd first.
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

THE REAL GUIDE-

1. champloo.py

2. PATH A(No server)- Open the UI
   PATH B(Yes server) - Open the UI through server, do it with python

3. Please your EARS!!