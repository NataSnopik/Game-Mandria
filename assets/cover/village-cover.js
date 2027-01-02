(() => {
    const startModal = document.getElementById('startModal');
    const scene = startModal.querySelector('.living-illustration');
    const clue = scene.querySelector('.living-clue');
    const options = [...scene.querySelectorAll('.living-option')];
    const status = startModal.querySelector('.living-status');
    const revealedWord = scene.querySelector('.living-revealed-word');
    const logoTitle = document.getElementById('targetGreekDisplay');
    const logoRow = logoTitle.closest('.target-word');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const logoAsset = 'assets/cover/mandria-logo-animation.gif?v=3';
    const greekLogoAsset = 'assets/cover/mandria-logo-greek.png';
    // The exported GIF reaches the M landing at frame 29 (580 ms).
    const logoLandingTime = 580;
    const logoDuration = 2810;
    let logoBlob;
    if (location.protocol !== 'file:') {
        fetch(logoAsset)
            .then(response => response.ok ? response.blob() : null)
            .then(blob => { logoBlob = blob; })
            .catch(() => {});
    }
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
    // The figure dimensions use the cropped artwork's natural proportions.
    // Offsets compensate for asymmetrical visual mass, especially tails and ears.
    const coverAnimals = {
        cat:       { plate: 'terracotta', width: 66, height: 75, x: 0, y: -2.5 },
        dog:       { plate: 'sky',        width: 57, height: 76, x: -2, y: -2.5, split: true, pivot: '61% 46%' },
        chicken:   { plate: 'gold',       width: 61, height: 79, x: -1.5, y: 0, split: true, pivot: '68% 42%' },
        fox:       { plate: 'teal',       width: 64, height: 74, x: -.5, y: -2, split: true, pivot: '67% 47%' },
        owl:       { plate: 'sky',        width: 53, height: 75, x: 0, y: 0 },
        bat:       { plate: 'terracotta', width: 87, height: 44.4, x: 0, y: 1, split: true, pivot: '50% 59%' },
        bear:      { plate: 'gold',       width: 61, height: 74, x: .5, y: -2.5 },
        tiger:     { plate: 'terracotta', width: 60, height: 74, x: -2.7, y: -2, motion: true, pivot: '67% 47%', angle: '4deg' },
        elephant:  { plate: 'sky',        width: 68, height: 63.6, x: -.5, y: 2, motion: true, pivot: '50% 44%', angle: '3deg' },
        butterfly: { plate: 'rose',       width: 73, height: 60.2, x: 0, y: -.8, motion: true, pivot: '50% 48%', angle: '5deg' },
        crab:      { plate: 'terracotta', width: 77, height: 68.5, x: .5, y: .8, motion: true, pivot: '25% 60%', angle: '5deg' },
        octopus:   { plate: 'teal',       width: 68, height: 70, x: 0, y: -1 }
    };
    let levelIndex = 0;
    let coverRequest = 0;
    const currentCover = () => covers[levelIndex];
    const targetAnimal = () => currentCover().target;
    let transitionTimer;
    let logoTimer;
    let logoAttempt = 0;
    let logoImage;
    let logoUrl;
    let reactionTimer;
    let autoPromptTimer;
    let autoPromptPending = false;
    let speechAttempt = 0;
    let reactingOption;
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
        if (scene.dataset.phase === 'ready' && !reactingOption) status.textContent = choicePrompt;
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
            if (attempt === speechAttempt && animalId === targetAnimal() && scene.dataset.phase === 'ready' && !reactingOption) {
                status.textContent = choicePrompt;
            }
        }).catch(error => {
            if (attempt === speechAttempt && retryOnGesture && error.name === 'NotAllowedError' && ['loading', 'ready'].includes(scene.dataset.phase)) {
                autoPromptPending = true;
                if (scene.dataset.phase === 'ready') status.textContent = 'Tap the speaker, then match the animal.';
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
        if (!logoRow.classList.contains('is-logo-playing')) showGreekLogo();
    }
    function stopLogoCelebration() {
        logoAttempt++;
        clearTimeout(logoTimer);
        logoRow.classList.remove('is-logo-playing');
        logoImage?.remove();
        logoImage = null;
        if (logoUrl) URL.revokeObjectURL(logoUrl);
        logoUrl = null;
    }
    function positionLogoCelebration() {
        const staticLogo = logoTitle.querySelector('.mandria-wordmark');
        if (!staticLogo || !logoImage) return;
        const mark = staticLogo.getBoundingClientRect();
        const row = logoRow.getBoundingClientRect();
        // The transparent export has extra space above the baseline for the jumps.
        const scale = mark.width / 1342;
        logoImage.style.width = 1400 * scale + 'px';
        logoImage.style.left = mark.left - row.left - 29 * scale + 'px';
        logoImage.style.top = mark.top - row.top - 277 * scale + 'px';
    }
    function showGreekLogo() {
        stopLogoCelebration();
        const attempt = logoAttempt;
        logoImage = new Image();
        logoImage.className = 'living-logo-celebration';
        logoImage.alt = 'Μανδριά';
        logoImage.lang = 'el';
        logoImage.onload = () => {
            if (attempt !== logoAttempt) return;
            positionLogoCelebration();
            logoRow.classList.add('is-logo-playing');
        };
        logoRow.append(logoImage);
        positionLogoCelebration();
        logoImage.src = greekLogoAsset;
    }
    function playLogoCelebration(onStart) {
        stopLogoCelebration();
        if (reducedMotion.matches) return;
        const attempt = logoAttempt;
        logoImage = new Image();
        logoImage.className = 'living-logo-celebration';
        logoImage.alt = 'Mandria';
        logoImage.onload = () => {
            if (attempt !== logoAttempt) return;
            positionLogoCelebration();
            logoRow.classList.add('is-logo-playing');
            // The one-way animation ends on the Greek wordmark and holds it.
            logoTimer = setTimeout(() => {
                logoImage.alt = 'Μανδριά';
                logoImage.lang = 'el';
            }, logoDuration);
            onStart();
        };
        logoImage.onerror = () => {
            if (attempt === logoAttempt) stopLogoCelebration();
        };
        logoRow.append(logoImage);
        positionLogoCelebration();
        // A fresh image URL restarts the single-play GIF on every new correct answer.
        logoUrl = logoBlob ? URL.createObjectURL(logoBlob) : null;
        logoImage.src = logoUrl || logoAsset + '&play=' + attempt;
    }
    reducedMotion.addEventListener('change', () => {
        if (reducedMotion.matches) {
            if (scene.dataset.phase === 'released' && !startModal.classList.contains('is-hidden')) {
                showGreekLogo();
            } else {
                stopLogoCelebration();
            }
        }
    });
    coverSpeaker.addEventListener('click', () => {
        if (!startModal.classList.contains('is-hidden') && startModal.classList.contains('living-cover')) {
            speak(true);
        }
    });

    function resolveChoice(button) {
        if (scene.dataset.phase !== 'ready') return;
        clearTimeout(autoPromptTimer);
        autoPromptPending = false;
        stopVoice();
        if (button.dataset.animal !== targetAnimal()) {
            reactToWrongChoice(button);
            return;
        }
        clearWrongReaction();
        options.forEach(option => {option.disabled = true;});
        scene.dataset.phase = 'impact';
        status.textContent = 'The word found its animal.';
        const finishImpact = () => {
            if (scene.dataset.phase !== 'impact') return;
            reveal();
            speak();
        };
        if (reducedMotion.matches) {
            transitionTimer = setTimeout(finishImpact, 1);
            return;
        }
        // Keep the correct answer usable even if the image cannot load promptly.
        transitionTimer = setTimeout(() => {
            stopLogoCelebration();
            finishImpact();
        }, logoLandingTime + 370);
        playLogoCelebration(() => {
            clearTimeout(transitionTimer);
            transitionTimer = setTimeout(finishImpact, logoLandingTime);
        });
    }
    options.forEach(button => button.addEventListener('click', () => resolveChoice(button)));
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
    function replaceCoverImage(image, source, imageLoads) {
        // A fresh element never displays the previous level's decoded bitmap
        // while its new source is loading, even when the figure proportions change.
        const replacement = image.cloneNode(false);
        replacement.removeAttribute('src');
        image.replaceWith(replacement);
        if (source) {
            replacement.src = source;
            imageLoads.push(replacement.decode());
        }
        return replacement;
    }
    async function showCover(index, promptImmediately = false, promptOnEntry = true) {
        const request = ++coverRequest;
        const imageLoads = [];
        clearTimeout(transitionTimer);
        stopLogoCelebration();
        clearTimeout(autoPromptTimer);
        autoPromptPending = false;
        clearWrongReaction();
        stopVoice();
        levelIndex = index;
        const cover = currentCover();
        const target = animalWord(cover.target);
        const level = vocabulary.levels[index];
        const alreadyUnlocked = unlockedLevels.has(index);
        scene.classList.add('is-switching');
        scene.setAttribute('aria-busy', 'true');
        scene.dataset.phase = 'loading';
        scene.dataset.level = String(index);
        status.textContent = 'Loading cover…';
        syncPlayAvailability();
        scene.setAttribute('aria-label', level.title + ' cover: discover a Greek animal name');
        scene.querySelector('.living-head h1').textContent = level.title;
        scene.querySelector('.living-release').setAttribute('aria-hidden', 'true');
        clue.append(coverSpeaker);
        options.forEach((button, position) => {
            button.disabled = true;
            const animal = animalWord(cover.animals[position]);
            button.dataset.animal = animal.id;
            button.setAttribute('aria-label', animal.en);
            const artwork = coverAnimals[animal.id];
            const path = 'assets/cover/figures/' + animal.id;
            button.dataset.plate = artwork.plate;
            button.style.setProperty('--figure-width', artwork.width + '%');
            button.style.setProperty('--figure-height', artwork.height + '%');
            button.style.setProperty('--figure-offset-x', artwork.x + '%');
            button.style.setProperty('--figure-offset-y', artwork.y + '%');
            button.style.setProperty('--head-origin', artwork.pivot || '50% 50%');
            button.style.setProperty('--reaction-angle', artwork.angle || '3deg');
            replaceCoverImage(button.querySelector('.living-reaction-body'), path + (artwork.split ? '-body.png' : '.png'), imageLoads);
            const headSource = artwork.split ? path + '-head.png' : artwork.motion ? path + '.png' : null;
            const head = replaceCoverImage(button.querySelector('.living-reaction-head'), headSource, imageLoads);
            head.hidden = !headSource;
            imageLoads.push(button.querySelector('.living-option-plate').decode());
            prepareVoice(animal.id, false);
            prepareVoice(animal.id, true);
        });
        const chosenToken = options.find(button => button.dataset.animal === target.id);
        const impact = scene.querySelector('.living-impact');
        impact.dataset.plate = chosenToken.dataset.plate;
        impact.style.cssText = chosenToken.style.cssText;
        impact.replaceChildren(...[...chosenToken.children].map(element => element.cloneNode(true)));
        for (const image of impact.querySelectorAll('img[src]')) imageLoads.push(image.decode());
        const hero = replaceCoverImage(scene.querySelector('.hero-cat'), cover.hero, imageLoads);
        hero.alt = 'Ceramic ' + target.en;
        replaceCoverImage(scene.querySelector('.fragments'), cover.fragments, imageLoads);
        if (index > 0) {
            const background = new Image();
            background.src = 'assets/cover/' + ['','wildlife-silhouette.png','zoo-silhouette.png','sea-silhouette.png'][index];
            imageLoads.push(background.decode());
        }
        revealedWord.querySelector('small').textContent = target.en;
        syncWord();
        if (promptImmediately && !alreadyUnlocked) speakAnimal(target.id, true);
        await Promise.allSettled(imageLoads);
        if (request !== coverRequest) return;
        scene.dataset.phase = 'ready';
        scene.removeAttribute('aria-busy');
        if (alreadyUnlocked) {
            reveal();
        } else {
            options.forEach(button => {button.disabled = false;});
            status.textContent = autoPromptPending ? 'Tap the speaker, then match the animal.' : choicePrompt;
            syncPlayAvailability();
            if (!promptImmediately && promptOnEntry) autoPromptTimer = setTimeout(speakPromptOnEntry, 160);
        }
        // Apply the final cover state before allowing the normal answer transitions.
        void scene.offsetWidth;
        scene.classList.remove('is-switching');
    }
    startModal.addEventListener('mandria:show-cover', event => showCover(event.detail.index, true));
    playButton.addEventListener('click', () => {
        clearTimeout(transitionTimer);
        stopLogoCelebration();
        clearTimeout(autoPromptTimer); autoPromptPending = false;
        clearWrongReaction();
        stopVoice();
    }, {capture: true});
    let wordResizeTimer;
    function scheduleWordFit() {
        clearTimeout(wordResizeTimer);
        wordResizeTimer = setTimeout(() => {
            fitWords();
            positionLogoCelebration();
        }, 140);
    }
    window.addEventListener('resize', scheduleWordFit);
    new ResizeObserver(scheduleWordFit).observe(scene);
    document.fonts.ready.then(fitWords);
    new MutationObserver(fitStatus).observe(status, {childList:true, characterData:true, subtree:true});
    showCover(0, false, !document.getElementById('gameWelcome') || document.getElementById('gameWelcome').hidden);
    document.addEventListener('pointerdown', handlePromptGesture, true);
    document.addEventListener('keydown', handlePromptGesture, true);
    document.addEventListener('visibilitychange', () => {
        if (autoPromptPending && !document.hidden) speakPromptOnEntry();
    });
})();
