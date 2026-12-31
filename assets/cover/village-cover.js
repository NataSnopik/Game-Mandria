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
    const vocabulary = window.MANDRIA_VOICE_DATA;
    const covers = [
        { target: 'cat', animals: ['dog', 'chicken', 'cat'], hero: 'assets/cover/village/cat-jump.png', fragments: 'assets/cover/village/terracotta-fragments.png' },
        { target: 'owl', animals: ['fox', 'owl', 'bat'], hero: 'assets/cover/levels/owl-jump.png', fragments: 'assets/cover/levels/sky-fragments.png' },
        { target: 'bear', animals: ['bear', 'tiger', 'elephant'], hero: 'assets/cover/levels/bear-jump.png', fragments: 'assets/cover/levels/gold-fragments.png' },
        { target: 'octopus', animals: ['butterfly', 'crab', 'octopus'], hero: 'assets/cover/levels/octopus-jump.png', fragments: 'assets/cover/levels/sea-teal-fragments.png' }
    ];
    const unlockedLevels = new Set();
    const reactions = {
        dog: { base: 'village/sky-base.png', body: 'village/dog-body.png', head: 'village/dog-head.png' },
        chicken: { base: 'village/gold-base.png', body: 'village/chicken-body.png', head: 'village/chicken-head.png' },
        fox: { base: 'levels/sea-teal-base.png', body: 'levels/fox-body.png', head: 'levels/fox-head-calm.png' },
        bat: { base: 'levels/terracotta-base.png', body: 'levels/bat-body.png', head: 'levels/bat-head-calm.png' },
        tiger: { base: 'levels/terracotta-base.png', body: 'levels/tiger-figure.png' },
        elephant: { base: 'levels/sky-base.png', body: 'levels/elephant-figure.png' },
        butterfly: { base: 'levels/rose-base.png', body: 'levels/butterfly-figure.png' },
        crab: { base: 'levels/terracotta-base.png', body: 'levels/crab-figure.png' }
    };
    let levelIndex = 0;
    const currentCover = () => covers[levelIndex];
    const targetAnimal = () => currentCover().target;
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
    const word = () => {
        const item = animalWord(targetAnimal());
        return includeArticle() ? item.art + ' ' + item.gr : item.gr;
    };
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
        return vocabulary.levels[levelIndex].words.find(item => item.id === animalId);
    }
    function prepareVoice(animalId, withArticle) {
        const key = animalId + ':' + withArticle;
        if (voiceClips.has(key)) return voiceClips.get(key);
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
            if (attempt === speechAttempt && animalId === targetAnimal() && scene.dataset.phase === 'ready' && !reactingOption && !queuedChoice) {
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
    function speak(explicit = false) { speakAnimal(targetAnimal(), false, explicit); }
    function speakPromptOnEntry() {
        if (scene.dataset.phase !== 'ready') return;
        if (document.hidden) {autoPromptPending = true; return;}
        speakAnimal(targetAnimal(), true);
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
        const recording = speakAnimal(targetAnimal(), false, true);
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
        unlockedLevels.add(levelIndex);
        scene.dataset.phase = 'released';
        scene.querySelector('.living-release').setAttribute('aria-hidden', 'false');
        revealedWord.append(coverSpeaker);
        fitWords();
        status.textContent = 'Correct! Level ' + (levelIndex + 1) + ' is unlocked.';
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
        if (button.dataset.animal !== targetAnimal()) {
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
    function showCover(index, promptImmediately = false) {
        clearTimeout(transitionTimer);
        clearTimeout(autoPromptTimer);
        autoPromptPending = false;
        clearQueuedChoice();
        clearWrongReaction();
        stopVoice();
        levelIndex = index;
        const cover = currentCover();
        const target = animalWord(cover.target);
        const level = vocabulary.levels[index];
        scene.dataset.level = String(index);
        scene.dataset.phase = 'ready';
        scene.setAttribute('aria-label', level.title + ' cover: discover a Greek animal name');
        scene.querySelector('.living-head h1').textContent = level.title;
        scene.querySelector('.living-release').setAttribute('aria-hidden', 'true');
        clue.append(coverSpeaker);
        options.forEach((button, position) => {
            const animal = animalWord(cover.animals[position]);
            button.dataset.animal = animal.id;
            button.setAttribute('aria-label', animal.en);
            button.querySelector(':scope > img').src = 'assets/ceramic-tokens/' + animal.id + '.png';
            const reaction = reactions[animal.id];
            if (reaction) {
                button.dataset.reaction = reaction.head ? 'head' : 'figure';
                const base = button.querySelector('.living-reaction-base');
                base.style.backgroundImage = 'url(assets/cover/' + reaction.base + ')';
                button.querySelector('.living-reaction-body').src = 'assets/cover/' + reaction.body;
                const head = button.querySelector('.living-reaction-head');
                head.hidden = !reaction.head;
                if (reaction.head) head.src = 'assets/cover/' + reaction.head;
                else head.removeAttribute('src');
            } else {
                delete button.dataset.reaction;
            }
            button.disabled = false;
            prepareVoice(animal.id, false);
            prepareVoice(animal.id, true);
        });
        scene.querySelector('.living-impact img').src = 'assets/ceramic-tokens/' + target.id + '.png';
        const hero = scene.querySelector('.hero-cat');
        hero.src = cover.hero;
        hero.alt = 'Ceramic ' + target.en;
        scene.querySelector('.fragments').src = cover.fragments;
        revealedWord.querySelector('small').textContent = target.en;
        syncWord();
        syncPlayAvailability();
        if (unlockedLevels.has(index)) {
            reveal();
        } else if (promptImmediately) {
            speakPromptOnEntry();
        } else {
            autoPromptTimer = setTimeout(speakPromptOnEntry, 160);
        }
    }
    startModal.addEventListener('mandria:show-cover', event => showCover(event.detail.index, true));
    playButton.addEventListener('click', () => {
        clearTimeout(transitionTimer);
        clearTimeout(autoPromptTimer); autoPromptPending = false;
        clearQueuedChoice();
        clearWrongReaction();
        stopVoice();
    });
    let wordResizeTimer;
    function scheduleWordFit() {
        clearTimeout(wordResizeTimer);
        wordResizeTimer = setTimeout(fitWords, 140);
    }
    window.addEventListener('resize', scheduleWordFit);
    new ResizeObserver(scheduleWordFit).observe(scene);
    document.fonts.ready.then(fitWords);
    new MutationObserver(fitStatus).observe(status, {childList:true, characterData:true, subtree:true});
    showCover(0);
    document.addEventListener('pointerdown', handlePromptGesture, true);
    document.addEventListener('keydown', handlePromptGesture, true);
    document.addEventListener('visibilitychange', () => {
        if (autoPromptPending && !document.hidden) speakPromptOnEntry();
    });
})();
