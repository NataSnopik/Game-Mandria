(function () {
    'use strict';

    const { levels, voices, fileName } = window.MANDRIA_VOICE_DATA;
    const allPrompts = levels.flatMap((level, levelIndex) => level.words.flatMap(word =>
        [false, true].map(article => ({ levelIndex, word, article, file: fileName(word, article) }))
    ));
    const promptsFor = voice => allPrompts.filter(prompt => window.MANDRIA_VOICE_DATA.voiceForWord(prompt.word) === voice);
    const total = allPrompts.length;
    const knownFile = (voice, file) => promptsFor(voice).some(prompt => prompt.file === file);
    const recordings = new Map();
    const folderFiles = new Set();
    const voiceDirectories = new Map();

    const $ = id => document.getElementById(id);
    const voiceTabs = $('voiceTabs');
    const levelSelect = $('levelSelect');
    const promptList = $('promptList');
    const recordButton = $('recordButton');
    const listenButton = $('listenButton');
    const previousButton = $('previousButton');
    const nextButton = $('nextButton');
    const connectButton = $('connectButton');
    const exportButton = $('exportButton');
    const player = $('recordingPlayer');

    let activeVoice = voices[0].id;
    let prompts = promptsFor(activeVoice);
    let activeIndex = 0;
    let database = null;
    let voicesFolder = null;
    let mediaRecorder = null;
    let microphone = null;
    let recordingTimer = null;
    let recordingLimit = null;
    let startedAt = 0;
    let playbackURL = null;
    let busy = false;

    const keyFor = (voice, file) => voice + '/' + file;
    const currentPrompt = () => prompts[activeIndex];
    const currentKey = () => keyFor(activeVoice, currentPrompt().file);
    const countVoice = voice => promptsFor(voice).filter(prompt => recordings.has(keyFor(voice, prompt.file))).length;
    const isRecording = () => mediaRecorder?.state === 'recording';
    const setRecordStatus = text => { $('recordingStatus').textContent = text; };
    const setSaveStatus = text => { $('saveStatus').textContent = text; };

    function openDatabase() {
        return new Promise((resolve, reject) => {
            if (!window.indexedDB) { reject(new Error('Browser storage is unavailable.')); return; }
            const request = indexedDB.open('mandria-voice-studio', 1);
            request.onupgradeneeded = () => request.result.createObjectStore('takes', { keyPath: 'key' });
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    function loadDrafts() {
        return new Promise((resolve, reject) => {
            const request = database.transaction('takes', 'readonly').objectStore('takes').getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    function saveDraft(key, blob) {
        if (!database) return Promise.resolve(false);
        return new Promise(resolve => {
            try {
                const transaction = database.transaction('takes', 'readwrite');
                transaction.objectStore('takes').put({ key, blob });
                transaction.oncomplete = () => resolve(true);
                transaction.onerror = transaction.onabort = () => resolve(false);
            } catch (error) { resolve(false); }
        });
    }

    function stopPlayback() {
        player.pause();
        player.removeAttribute('src');
        player.load();
        if (playbackURL) URL.revokeObjectURL(playbackURL);
        playbackURL = null;
        listenButton.textContent = 'Listen';
    }

    function render() {
        const prompt = currentPrompt();
        const locked = busy || isRecording();
        const level = levels[prompt.levelIndex];
        const levelPrompts = prompts.filter(item => item.levelIndex === prompt.levelIndex);
        const completed = levelPrompts.filter(item => recordings.has(keyFor(activeVoice, item.file))).length;
        const selected = recordings.has(currentKey());

        $('totalCount').textContent = recordings.size + ' / ' + total;
        $('totalProgress').max = total;
        $('totalProgress').value = recordings.size;
        for (const button of voiceTabs.querySelectorAll('button')) {
            button.setAttribute('aria-pressed', String(button.dataset.voice === activeVoice));
            button.querySelector('small').textContent = countVoice(button.dataset.voice) + ' / ' + promptsFor(button.dataset.voice).length;
            button.disabled = locked;
        }
        for (const option of levelSelect.options) option.disabled = !prompts.some(item => item.levelIndex === Number(option.value));
        levelSelect.value = String(prompt.levelIndex);
        levelSelect.disabled = locked;
        $('promptLevel').textContent = level.title;
        $('promptPosition').textContent = (activeIndex + 1) + ' / ' + prompts.length;
        $('animalImage').src = 'assets/ceramic-tokens/' + prompt.word.id + '.png';
        $('promptMode').textContent = prompt.article ? 'With article' : 'Word only';
        $('greekPrompt').textContent = (prompt.article ? prompt.word.art + ' ' : '') + prompt.word.gr;
        $('englishPrompt').textContent = prompt.word.en;
        $('levelProgress').textContent = completed + ' of ' + levelPrompts.length + ' saved';

        const fragment = document.createDocumentFragment();
        prompts.forEach((item, index) => {
            if (item.levelIndex !== prompt.levelIndex) return;
            const saved = recordings.has(keyFor(activeVoice, item.file));
            const li = document.createElement('li');
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'prompt-row';
            button.disabled = locked;
            button.setAttribute('aria-current', String(index === activeIndex));
            const title = document.createElement('span');
            title.lang = 'el';
            title.textContent = (item.article ? item.word.art + ' ' : '') + item.word.gr;
            const detail = document.createElement('small');
            detail.lang = 'en';
            detail.textContent = item.word.en + (item.article ? ' · Article' : '');
            title.append(detail);
            const status = document.createElement('span');
            status.className = 'row-status' + (saved ? '' : ' pending');
            status.textContent = saved ? '✓' : '○';
            status.setAttribute('aria-label', saved ? 'Recorded' : 'Not recorded');
            button.append(title, status);
            button.addEventListener('click', () => selectPrompt(index));
            li.append(button);
            fragment.append(li);
        });
        const oldScroll = promptList.scrollTop;
        promptList.replaceChildren(fragment);
        promptList.scrollTop = oldScroll;

        recordButton.disabled = busy && !isRecording();
        recordButton.classList.toggle('is-recording', isRecording());
        $('recordLabel').textContent = isRecording() ? 'Stop & save' : selected ? 'Record again' : 'Record';
        listenButton.disabled = locked || !selected;
        previousButton.disabled = locked || activeIndex === 0;
        nextButton.disabled = locked || activeIndex === prompts.length - 1;
        connectButton.disabled = locked || typeof window.showDirectoryPicker !== 'function';
        exportButton.disabled = locked || recordings.size === 0;
    }

    function selectPrompt(index) {
        if (busy || isRecording() || index < 0 || index >= prompts.length) return;
        const previousLevel = currentPrompt().levelIndex;
        stopPlayback();
        activeIndex = index;
        if (previousLevel !== currentPrompt().levelIndex) promptList.scrollTop = 0;
        render();
        const row = promptList.querySelector('[aria-current="true"]');
        if (row) {
            const listBounds = promptList.getBoundingClientRect();
            const rowBounds = row.getBoundingClientRect();
            if (rowBounds.top < listBounds.top) promptList.scrollTop += rowBounds.top - listBounds.top;
            if (rowBounds.bottom > listBounds.bottom) promptList.scrollTop += rowBounds.bottom - listBounds.bottom;
        }
        setRecordStatus(recordings.has(currentKey()) ? 'Recording saved. Listen or record again.' : 'Ready to record.');
    }

    function firstPromptInLevel(levelIndex) {
        const firstMissing = prompts.findIndex(prompt => prompt.levelIndex === levelIndex && !recordings.has(keyFor(activeVoice, prompt.file)));
        return firstMissing >= 0 ? firstMissing : prompts.findIndex(prompt => prompt.levelIndex === levelIndex);
    }

    function makeManifest(keys) {
        const available = {};
        for (const voice of voices) {
            available[voice.id] = promptsFor(voice.id).map(prompt => prompt.file).filter(file => keys.has(keyFor(voice.id, file)));
        }
        return 'window.MANDRIA_RECORDED_VOICES = ' + JSON.stringify(available, null, 2) + ';\n';
    }

    async function writeFile(directory, name, data) {
        const handle = await directory.getFileHandle(name, { create: true });
        const writable = await handle.createWritable();
        try { await writable.write(data); await writable.close(); }
        catch (error) { await writable.abort().catch(() => {}); throw error; }
    }

    async function saveToFolder(key, blob) {
        const [voice, file] = key.split('/');
        await writeFile(voiceDirectories.get(voice), file, blob);
        folderFiles.add(key);
        await writeFile(voicesFolder, 'manifest.js', makeManifest(folderFiles));
    }

    async function connectFolder() {
        if (busy || isRecording()) return;
        busy = true;
        render();
        let root;
        try { root = await window.showDirectoryPicker({ mode: 'readwrite' }); }
        catch (error) {
            busy = false;
            if (error.name !== 'AbortError') setSaveStatus('Folder access was unavailable. Download the ZIP instead.');
            render();
            return;
        }
        try {
            // Validate that the selected folder is Mandria before writing files.
            await root.getFileHandle('index.html');
            const assets = await root.getDirectoryHandle('assets');
            await assets.getFileHandle('voice-data.js');
            voicesFolder = await assets.getDirectoryHandle('voices', { create: true });
            voiceDirectories.clear();
            folderFiles.clear();
            for (const voice of voices) {
                const directory = await voicesFolder.getDirectoryHandle(voice.id, { create: true });
                voiceDirectories.set(voice.id, directory);
                for await (const [name, handle] of directory.entries()) {
                    if (handle.kind !== 'file' || !knownFile(voice.id, name)) continue;
                    const file = await handle.getFile();
                    if (file.size <= 44) continue;
                    const key = keyFor(voice.id, name);
                    folderFiles.add(key);
                    recordings.set(key, file);
                    await saveDraft(key, file);
                }
            }
            // Do not replace an existing project take with an older browser draft.
            for (const [key, blob] of recordings) {
                if (folderFiles.has(key)) continue;
                const [voice, file] = key.split('/');
                await writeFile(voiceDirectories.get(voice), file, blob);
                folderFiles.add(key);
            }
            await writeFile(voicesFolder, 'manifest.js', makeManifest(folderFiles));
            connectButton.textContent = 'Folder connected';
            setSaveStatus('Connected to ' + root.name + '. New takes are saved to the game automatically.');
        } catch (error) {
            voicesFolder = null;
            voiceDirectories.clear();
            folderFiles.clear();
            connectButton.textContent = 'Connect game folder';
            if (error.name !== 'AbortError') setSaveStatus('Could not connect. Select the Mandria game folder, or download the ZIP instead.');
        } finally {
            busy = false;
            render();
        }
    }

    function encodeWav(samples, sampleRate) {
        const buffer = new ArrayBuffer(44 + samples.length * 2);
        const view = new DataView(buffer);
        const putText = (offset, value) => [...value].forEach((letter, index) => view.setUint8(offset + index, letter.charCodeAt(0)));
        putText(0, 'RIFF'); view.setUint32(4, buffer.byteLength - 8, true); putText(8, 'WAVE');
        putText(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
        view.setUint16(22, 1, true); view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true);
        view.setUint16(32, 2, true); view.setUint16(34, 16, true);
        putText(36, 'data'); view.setUint32(40, samples.length * 2, true);
        for (let i = 0; i < samples.length; i++) {
            const sample = Math.max(-1, Math.min(1, samples[i]));
            view.setInt16(44 + i * 2, Math.round(sample * (sample < 0 ? 32768 : 32767)), true);
        }
        return new Blob([buffer], { type: 'audio/wav' });
    }

    async function prepareWav(blob) {
        const context = new AudioContext();
        let decoded;
        try { decoded = await context.decodeAudioData(await blob.arrayBuffer()); }
        finally { await context.close(); }
        const rate = 24000;
        const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(decoded.duration * rate)), rate);
        const source = offline.createBufferSource();
        source.buffer = decoded;
        source.connect(offline.destination);
        source.start();
        const samples = (await offline.startRendering()).getChannelData(0);
        let peak = 0;
        for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
        if (peak < 0.003 || samples.length < rate * 0.25) throw new Error('No clear audio captured. Please record the word again.');
        // Remove only long silent margins; retain consonants and natural pauses.
        const threshold = Math.max(0.0015, peak * 0.008);
        let first = 0, last = samples.length - 1;
        while (first < last && Math.abs(samples[first]) < threshold) first++;
        while (last > first && Math.abs(samples[last]) < threshold) last--;
        const margin = Math.round(rate * 0.15);
        const trimmed = samples.subarray(Math.max(0, first - margin), Math.min(samples.length, last + margin + 1));
        return encodeWav(trimmed, rate);
    }

    function stopRecording() {
        if (!isRecording()) return;
        busy = true;
        clearInterval(recordingTimer);
        clearTimeout(recordingLimit);
        mediaRecorder.stop();
        setRecordStatus('Saving recording…');
        render();
    }

    async function finishRecording(recorder, stream, chunks, key) {
        clearInterval(recordingTimer);
        clearTimeout(recordingLimit);
        stream.getTracks().forEach(track => track.stop());
        microphone = null;
        mediaRecorder = null;
        busy = true;
        try {
            const blob = new Blob(chunks, { type: recorder.mimeType || chunks[0]?.type });
            const wav = await prepareWav(blob);
            recordings.set(key, wav);
            const persisted = await saveDraft(key, wav);
            if (voicesFolder) {
                try {
                    await saveToFolder(key, wav);
                    setSaveStatus('Saved to the game folder. You can listen to the take or continue.');
                } catch (error) {
                    setSaveStatus('Could not write to the game folder. The take is available here; download the ZIP or reconnect the folder.');
                }
            } else if (persisted) {
                setSaveStatus('Saved in this browser. Connect the game folder or download the ZIP to use it in Mandria.');
            } else {
                setSaveStatus('Browser storage is unavailable. Download the ZIP before closing this page.');
            }
            setRecordStatus('Recording saved. Listen or record again.');
        } catch (error) {
            setRecordStatus(error.message || 'Could not save this take. Please record it again.');
        } finally {
            busy = false;
            render();
        }
    }

    async function startRecording() {
        if (busy || isRecording()) return;
        stopPlayback();
        busy = true;
        render();
        let stream;
        try {
            if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder !== 'function') {
                throw new Error('Microphone recording is unavailable. Open this page in a browser that supports recording.');
            }
            stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true }, video: false });
            microphone = stream;
            const mimeType = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(type => MediaRecorder.isTypeSupported(type));
            const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
            const key = currentKey();
            const chunks = [];
            recorder.addEventListener('dataavailable', event => { if (event.data.size) chunks.push(event.data); });
            recorder.addEventListener('stop', () => finishRecording(recorder, stream, chunks, key), { once: true });
            recorder.addEventListener('error', () => {
                if (recorder.state === 'recording') stopRecording();
            });
            recorder.start();
            mediaRecorder = recorder;
            startedAt = performance.now();
            busy = false;
            render();
            setRecordStatus('Recording · 0:00');
            recordingTimer = setInterval(() => {
                const seconds = Math.floor((performance.now() - startedAt) / 1000);
                setRecordStatus('Recording · 0:' + String(seconds).padStart(2, '0'));
            }, 200);
            recordingLimit = setTimeout(stopRecording, 10000);
        } catch (error) {
            stream?.getTracks().forEach(track => track.stop());
            microphone = null;
            mediaRecorder = null;
            busy = false;
            setRecordStatus(error.name === 'NotAllowedError' ? 'Microphone access was not allowed. Enable it in the browser and try again.' : error.message);
            render();
        }
    }

    const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
        for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ ((value & 1) ? 0xedb88320 : 0);
        return value >>> 0;
    });

    function crc32(bytes) {
        let crc = 0xffffffff;
        for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
        return (crc ^ 0xffffffff) >>> 0;
    }

    async function makeZip(files) {
        const localParts = [], directoryParts = [];
        const encoder = new TextEncoder();
        let offset = 0, directorySize = 0;
        for (const [name, blob] of files) {
            const filename = encoder.encode(name);
            const bytes = new Uint8Array(await blob.arrayBuffer());
            const crc = crc32(bytes);
            const local = new DataView(new ArrayBuffer(30));
            local.setUint32(0, 0x04034b50, true); local.setUint16(4, 20, true); local.setUint16(6, 0x800, true);
            local.setUint16(12, 0x21, true); local.setUint32(14, crc, true); local.setUint32(18, bytes.length, true);
            local.setUint32(22, bytes.length, true); local.setUint16(26, filename.length, true);
            localParts.push(local.buffer, filename, bytes);
            const central = new DataView(new ArrayBuffer(46));
            central.setUint32(0, 0x02014b50, true); central.setUint16(4, 20, true); central.setUint16(6, 20, true); central.setUint16(8, 0x800, true);
            central.setUint16(14, 0x21, true); central.setUint32(16, crc, true); central.setUint32(20, bytes.length, true);
            central.setUint32(24, bytes.length, true); central.setUint16(28, filename.length, true); central.setUint32(42, offset, true);
            directoryParts.push(central.buffer, filename);
            offset += 30 + filename.length + bytes.length;
            directorySize += 46 + filename.length;
        }
        const end = new DataView(new ArrayBuffer(22));
        end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
        end.setUint32(12, directorySize, true); end.setUint32(16, offset, true);
        return new Blob([...localParts, ...directoryParts, end.buffer], { type: 'application/zip' });
    }

    async function exportZip() {
        if (busy || isRecording() || !recordings.size) return;
        busy = true;
        render();
        try {
            const files = [...recordings].map(([key, blob]) => ['assets/voices/' + key, blob]);
            files.push(['assets/voices/manifest.js', new Blob([makeManifest(new Set(recordings.keys()))], { type: 'text/javascript' })]);
            const zip = await makeZip(files);
            const url = URL.createObjectURL(zip);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'Mandria-voice-recordings.zip';
            link.click();
            setTimeout(() => URL.revokeObjectURL(url), 10000);
            setSaveStatus('ZIP prepared. Extract it into the Mandria game folder, then refresh the game.');
        } catch (error) {
            setSaveStatus('Could not export the ZIP. Your takes are still available here.');
        } finally {
            busy = false;
            render();
        }
    }

    for (const voice of voices) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'voice-tab';
        button.dataset.voice = voice.id;
        const label = document.createElement('span');
        label.textContent = voice.label;
        button.append(label, document.createElement('small'));
        button.addEventListener('click', () => {
            const level = currentPrompt().levelIndex;
            activeVoice = voice.id;
            prompts = promptsFor(activeVoice);
            activeIndex = 0;
            selectPrompt(Math.max(0, firstPromptInLevel(level)));
        });
        voiceTabs.append(button);
    }
    levels.forEach((level, index) => levelSelect.add(new Option(level.title, index)));
    levelSelect.addEventListener('change', () => selectPrompt(firstPromptInLevel(Number(levelSelect.value))));
    recordButton.addEventListener('click', () => isRecording() ? stopRecording() : startRecording());
    previousButton.addEventListener('click', () => selectPrompt(activeIndex - 1));
    nextButton.addEventListener('click', () => selectPrompt(activeIndex + 1));
    listenButton.addEventListener('click', async () => {
        if (!player.paused) { stopPlayback(); return; }
        const blob = recordings.get(currentKey());
        if (!blob) return;
        stopPlayback();
        playbackURL = URL.createObjectURL(blob);
        player.src = playbackURL;
        try { await player.play(); listenButton.textContent = 'Stop'; }
        catch (error) { setRecordStatus('This take could not be played. Try recording it again.'); }
    });
    player.addEventListener('ended', stopPlayback);
    connectButton.addEventListener('click', connectFolder);
    exportButton.addEventListener('click', exportZip);
    window.addEventListener('pagehide', () => microphone?.getTracks().forEach(track => track.stop()));
    window.addEventListener('beforeunload', event => {
        if (!database && [...recordings.keys()].some(key => !folderFiles.has(key))) event.preventDefault();
    });

    render();
    (async () => {
        try {
            database = await openDatabase();
            for (const take of await loadDrafts()) {
                const [voice, file] = take.key.split('/');
                if (voices.some(item => item.id === voice) && knownFile(voice, file) && take.blob.size > 44) recordings.set(take.key, take.blob);
            }
            if (recordings.size) selectPrompt(firstPromptInLevel(0));
        } catch (error) {
            database = null;
            setSaveStatus('Browser storage is unavailable. Connect the game folder or download the ZIP before closing this page.');
        }
        if (typeof window.showDirectoryPicker !== 'function') {
            setSaveStatus('Direct folder access is unavailable in this browser. Download the ZIP to use your recordings in the game.');
        }
        render();
    })();
})();
