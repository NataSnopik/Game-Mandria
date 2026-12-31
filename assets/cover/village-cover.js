(() => {
    const startModal = document.getElementById('startModal');
    const scene = startModal.querySelector('.living-illustration');
    const clue = scene.querySelector('.living-clue');
    const options = [...scene.querySelectorAll('.living-option')];
    const status = startModal.querySelector('.living-status');
    const revealedWord = scene.querySelector('.living-revealed-word');
    const article = document.getElementById('articleToggleBtn');
    const audioToggle = document.getElementById('audioToggleBtn');
    const playButton = document.getElementById('startGameBtn');
    const coverSpeaker = document.getElementById('replayVoiceBtn');
    let transitionTimer;
    let reactionTimer;
    let autoPromptTimer;
    let autoPromptPending = false;
    let speechAttempt = 0;
    let reactingOption;
    let clip;
    const voiceClips = new Map();
    const includeArticle = () => article.getAttribute('aria-checked') === 'true';
    const isMuted = () => audioToggle.getAttribute('aria-pressed') !== 'true';
    const word = () => includeArticle() ? 'η γάτα' : 'γάτα';

    function fitWordLine(container, label, accessory) {
        label.style.fontSize = '';
        if (!container.clientWidth || !label.offsetWidth) return;
        const gap = parseFloat(getComputedStyle(container).columnGap) || 0;
        const available = container.clientWidth - (accessory ? accessory.offsetWidth + gap : 0) - 2;
        if (label.offsetWidth > available && available > 0) {
            const size = parseFloat(getComputedStyle(label).fontSize);
            label.style.fontSize = (size * available / label.offsetWidth) + 'px';
        }
    }
    function fitStatus() {
        status.style.fontSize = '';
        if (status.clientWidth && status.scrollWidth > status.clientWidth) {
            const size = parseFloat(getComputedStyle(status).fontSize);
            status.style.fontSize = Math.max(9, size * (status.clientWidth - 2) / status.scrollWidth) + 'px';
        }
    }
    function fitWords() {
        fitWordLine(clue, clue.querySelector('.living-clue-word'), null);
        fitWordLine(revealedWord, revealedWord.querySelector('span'), revealedWord.querySelector('small'));
        fitStatus();
    }
    function syncWord() {
        scene.querySelector('.living-clue-word').textContent = word();
        revealedWord.querySelector('span').textContent = word();
        clue.classList.toggle('article-on', includeArticle());
        revealedWord.classList.toggle('article-on', includeArticle());
        if (scene.dataset.phase === 'ready' && !reactingOption) status.textContent = 'Which animal is ' + word() + '?';
        requestAnimationFrame(fitWords);
    }
    function stopVoice() {
        speechAttempt++;
        if (clip) {
            clip.pause();
            clip.currentTime = 0;
            clip = null;
        }
    }
    function animalWord(animalId) {
        return window.MANDRIA_VOICE_DATA.levels[0].words.find(item => item.id === animalId);
    }
    function prepareVoice(animalId, withArticle) {
        const key = animalId + ':' + withArticle;
        if (voiceClips.has(key)) return voiceClips.get(key);
        const vocabulary = window.MANDRIA_VOICE_DATA;
        const item = animalWord(animalId);
        if (!item) return null;
        const voice = vocabulary.voiceForWord(item);
        const recording = new Audio('assets/voices/' + voice + '/' + vocabulary.fileName(item, withArticle));
        recording.preload = 'auto';
        voiceClips.set(key, recording);
        return recording;
    }
    function speakAnimal(animalId, retryOnGesture = false, explicit = false) {
        if ((!explicit && isMuted()) || !startModal.classList.contains('living-cover') || startModal.classList.contains('is-hidden')) return;
        clearTimeout(autoPromptTimer);
        autoPromptPending = false;
        stopVoice();
        const attempt = speechAttempt;
        clip = prepareVoice(animalId, includeArticle());
        if (!clip) return;
        clip.currentTime = 0;
        clip.play().then(() => {
            if (attempt === speechAttempt && animalId === 'cat' && scene.dataset.phase === 'ready' && !reactingOption) {
                status.textContent = 'Which animal is ' + word() + '?';
            }
        }).catch(error => {
            if (attempt === speechAttempt && retryOnGesture && error.name === 'NotAllowedError' && scene.dataset.phase === 'ready') {
                autoPromptPending = true;
                status.textContent = 'Tap the speaker, then choose an animal.';
            }
        });
    }
    function speak(explicit = false) { speakAnimal('cat', false, explicit); }
    function speakPromptOnEntry() {
        if (scene.dataset.phase !== 'ready') return;
        if (document.hidden) {autoPromptPending = true; return;}
        speakAnimal('cat', true);
    }
    function handlePromptGesture(event) {
        if (!autoPromptPending || scene.dataset.phase !== 'ready') return;
        if (event.target instanceof Element && event.target.closest('.living-option, #startGameBtn, #audioToggleBtn, #articleToggleBtn, #replayVoiceBtn, .level-pill')) return;
        speakPromptOnEntry();
    }
    function clearWrongReaction() {
        clearTimeout(reactionTimer);
        if (reactingOption) {
            reactingOption.classList.remove('reacting');
            reactingOption = null;
        }
    }
    function reactToWrongChoice(button) {
        clearWrongReaction();
        reactingOption = button;
        const item = animalWord(button.dataset.animal);
        void button.offsetWidth;
        button.classList.add('reacting');
        status.textContent = (includeArticle() ? item.art + ' ' : '') + item.gr + ' · ' + item.en;
        speakAnimal(button.dataset.animal);
        reactionTimer = setTimeout(() => {
            clearWrongReaction();
            if (scene.dataset.phase === 'ready' && !reactingOption) status.textContent = 'Which animal is ' + word() + '?';
        }, 1800);
    }
    function reveal() {
        scene.dataset.phase = 'released';
        scene.querySelector('.living-release').setAttribute('aria-hidden', 'false');
        status.textContent = 'One word is alive. Nine to discover.';
        options.forEach(button => {button.disabled = true;});
    }
    coverSpeaker.addEventListener('click', () => {
        if (!startModal.classList.contains('is-hidden') && startModal.classList.contains('living-cover')) {
            speak(true);
        }
    });

    options.forEach(button => button.addEventListener('click', () => {
        if (scene.dataset.phase !== 'ready') return;
        if (button.dataset.animal !== 'cat') {
            reactToWrongChoice(button);
            return;
        }
        clearWrongReaction();
        stopVoice();
        options.forEach(option => {option.disabled = true;});
        scene.dataset.phase = 'impact';
        status.textContent = 'The word found its animal.';
        const duration = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 560;
        transitionTimer = setTimeout(() => {
            reveal();
            speak();
        }, duration);
    }));
    article.addEventListener('click', () => requestAnimationFrame(() => {
        syncWord();
        if (scene.dataset.phase === 'ready' && !reactingOption) speakPromptOnEntry();
    }));
    audioToggle.addEventListener('click', () => {
        if (isMuted()) {
            clearTimeout(autoPromptTimer);
            autoPromptPending = false;
            stopVoice();
        } else {
            speakPromptOnEntry();
        }
    });
    document.querySelectorAll('.level-pill').forEach(button => button.addEventListener('click', () => {
        const first = button.dataset.level === '0';
        startModal.classList.toggle('living-cover', first);
        if (!first) {
            clearTimeout(autoPromptTimer);
            autoPromptPending = false;
            clearWrongReaction();
            stopVoice();
        } else {
            syncWord();
            speakPromptOnEntry();
        }
    }));
    playButton.addEventListener('click', () => {
        clearTimeout(transitionTimer);
        clearTimeout(autoPromptTimer); autoPromptPending = false;
        clearWrongReaction();
        stopVoice();
    });
    for (const animalId of ['cat', 'dog', 'chicken']) {
        prepareVoice(animalId, false);
        prepareVoice(animalId, true);
    }
    let wordResizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(wordResizeTimer);
        wordResizeTimer = setTimeout(fitWords, 140);
    });
    new MutationObserver(fitStatus).observe(status, {childList:true, characterData:true, subtree:true});
    syncWord();
    autoPromptTimer = setTimeout(speakPromptOnEntry, 160);
    document.addEventListener('pointerdown', handlePromptGesture, true);
    document.addEventListener('keydown', handlePromptGesture, true);
    document.addEventListener('visibilitychange', () => {
        if (autoPromptPending && !document.hidden) speakPromptOnEntry();
    });
})();
