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
    const coverSpeaker = document.getElementById('livingCoverSpeaker');
    let transitionTimer;
    let reactionTimer;
    let autoPromptTimer;
    let autoPromptPending = false;
    let speechAttempt = 0;
    let reactingOption;
    let queuedChoice;
    let clip;
    const voiceClips = new Map();
    const includeArticle = () => article.getAttribute('aria-checked') === 'true';
    const isMuted = () => audioToggle.getAttribute('aria-pressed') !== 'true';
    const word = () => includeArticle() ? 'η γάτα' : 'γάτα';
    const choicePrompt = 'Choose the matching animal to unlock Play.';

    function syncPlayAvailability() {
        const villageCover = startModal.classList.contains('living-cover');
        playButton.disabled = villageCover && scene.dataset.phase !== 'released';
        if (villageCover) {
            playButton.setAttribute('aria-describedby', status.id);
        } else {
            playButton.removeAttribute('aria-describedby');
        }
    }

    function fitWordLine(container, label) {
        label.style.fontSize = '';
        if (!container.clientWidth || !label.offsetWidth) return;
        const gap = parseFloat(getComputedStyle(container).columnGap) || 0;
        const accessories = [...container.children].filter(child => child !== label);
        const accessoryWidth = accessories.reduce((total, child) => total + child.offsetWidth + gap, 0);
        const available = container.clientWidth - accessoryWidth - 2;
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
        fitWordLine(clue, clue.querySelector('.living-clue-word'));
        fitWordLine(revealedWord, revealedWord.querySelector('span'));
        fitStatus();
    }
    function syncWord() {
        scene.querySelector('.living-clue-word').textContent = word();
        revealedWord.querySelector('span').textContent = word();
        clue.classList.toggle('article-on', includeArticle());
        revealedWord.classList.toggle('article-on', includeArticle());
        if (scene.dataset.phase === 'ready' && !reactingOption && !queuedChoice) status.textContent = choicePrompt;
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
        const recording = clip;
        recording.play().then(() => {
            if (attempt === speechAttempt && animalId === 'cat' && scene.dataset.phase === 'ready' && !reactingOption && !queuedChoice) {
                status.textContent = choicePrompt;
            }
        }).catch(error => {
            if (attempt === speechAttempt && retryOnGesture && error.name === 'NotAllowedError' && scene.dataset.phase === 'ready') {
                autoPromptPending = true;
                status.textContent = 'Tap the speaker, then match the animal.';
            }
        });
        return recording;
    }
    function speak(explicit = false) { speakAnimal('cat', false, explicit); }
    function speakPromptOnEntry() {
        if (scene.dataset.phase !== 'ready') return;
        if (document.hidden) {autoPromptPending = true; return;}
        speakAnimal('cat', true);
    }
    function handlePromptGesture(event) {
        if (!autoPromptPending || scene.dataset.phase !== 'ready') return;
        if (event.target instanceof Element && event.target.closest('.living-option, #startGameBtn, #audioToggleBtn, #articleToggleBtn, #replayVoiceBtn, #livingCoverSpeaker, .level-pill')) return;
        speakPromptOnEntry();
    }
    function clearWrongReaction() {
        clearTimeout(reactionTimer);
        if (reactingOption) {
            reactingOption.classList.remove('reacting');
            reactingOption = null;
        }
    }
    function clearQueuedChoice() {
        if (!queuedChoice) return;
        clearTimeout(queuedChoice.timer);
        queuedChoice.recording.removeEventListener('ended', queuedChoice.finish);
        queuedChoice.recording.removeEventListener('error', queuedChoice.finish);
        queuedChoice.button.classList.remove('pending');
        queuedChoice = null;
    }
    function queueChoiceAfterPrompt(button) {
        if (queuedChoice) {
            queuedChoice.button.classList.remove('pending');
            queuedChoice.button = button;
            button.classList.add('pending');
            return;
        }
        // A blocked autoplay attempt can be unlocked by the first animal tap.
        // Pronounce the clue before evaluating that same choice.
        const recording = speakAnimal('cat', false, true);
        if (!recording) {
            resolveChoice(button);
            return;
        }
        const finish = () => {
            const chosen = queuedChoice?.button;
            clearQueuedChoice();
            if (chosen && startModal.classList.contains('living-cover') && scene.dataset.phase === 'ready') {
                resolveChoice(chosen);
            }
        };
        const duration = Number.isFinite(recording.duration) ? recording.duration * 1000 : 1400;
        const timer = setTimeout(finish, Math.max(900, duration + 220));
        queuedChoice = {button, recording, finish, timer};
        button.classList.add('pending');
        status.textContent = 'Listen to the word.';
        recording.addEventListener('ended', finish, {once:true});
        recording.addEventListener('error', finish, {once:true});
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
            if (scene.dataset.phase === 'ready' && !reactingOption) status.textContent = choicePrompt;
        }, 1800);
    }
    function reveal() {
        scene.dataset.phase = 'released';
        scene.querySelector('.living-release').setAttribute('aria-hidden', 'false');
        revealedWord.append(coverSpeaker);
        fitWords();
        status.textContent = 'Correct! Level 1 is unlocked.';
        options.forEach(button => {button.disabled = true;});
        syncPlayAvailability();
    }
    coverSpeaker.addEventListener('click', () => {
        if (!startModal.classList.contains('is-hidden') && startModal.classList.contains('living-cover')) {
            clearQueuedChoice();
            speak(true);
        }
    });

    function resolveChoice(button) {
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
    }
    options.forEach(button => button.addEventListener('click', () => {
        if (scene.dataset.phase !== 'ready') return;
        if (autoPromptPending || queuedChoice) {
            queueChoiceAfterPrompt(button);
        } else {
            resolveChoice(button);
        }
    }));
    article.addEventListener('click', () => requestAnimationFrame(() => {
        clearQueuedChoice();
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
        syncPlayAvailability();
        if (!first) {
            clearTimeout(autoPromptTimer);
            autoPromptPending = false;
            clearQueuedChoice();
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
        clearQueuedChoice();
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
    syncPlayAvailability();
    autoPromptTimer = setTimeout(speakPromptOnEntry, 160);
    document.addEventListener('pointerdown', handlePromptGesture, true);
    document.addEventListener('keydown', handlePromptGesture, true);
    document.addEventListener('visibilitychange', () => {
        if (autoPromptPending && !document.hidden) speakPromptOnEntry();
    });
})();
