// Measured median RGB values of the saturated blue ceramic material in the artwork.
// The approved cat stays untouched. The other animals use a slightly softer cobalt.
(function () {
    'use strict';

    const ceramicBlue = [35, 64, 149];

    const tokenMedians = {
        "bat": [49, 67, 133],
        "bear": [48, 67, 126],
        "bee": [42, 60, 120],
        "butterfly": [39, 61, 131],
        "chicken": [43, 65, 142],
        "cow": [43, 64, 143],
        "crab": [44, 64, 132],
        "crocodile": [45, 71, 151],
        "deer": [49, 69, 130],
        "dog": [54, 73, 149],
        "dolphin": [48, 72, 147],
        "donkey": [50, 65, 123],
        "duck": [48, 68, 144],
        "elephant": [40, 63, 136],
        "fish": [45, 63, 123],
        "fox": [45, 63, 127],
        "frog": [49, 70, 135],
        "giraffe": [49, 69, 138],
        "hedgehog": [47, 62, 120],
        "hippo": [38, 63, 139],
        "horse": [57, 73, 141],
        "ladybug": [49, 67, 131],
        "lion": [43, 58, 124],
        "lizard": [41, 70, 163],
        "monkey": [42, 63, 137],
        "mouflon": [35, 64, 151],
        "octopus": [47, 69, 144],
        "owl": [45, 61, 120],
        "parrot": [47, 68, 142],
        "penguin": [45, 63, 127],
        "pig": [56, 72, 143],
        "rabbit": [54, 69, 140],
        "shark": [46, 74, 150],
        "sheep": [49, 67, 140],
        "snake": [41, 60, 131],
        "squirrel": [49, 68, 132],
        "tiger": [35, 57, 130],
        "turtle": [56, 72, 136],
        "whale": [48, 72, 149],
        "wolf": [58, 72, 124],
        "zebra": [34, 53, 118],
    };

    const jumpMedians = {
        "bat": [63, 71, 123],
        "bear": [59, 67, 120],
        "bee": [60, 70, 124],
        "butterfly": [63, 74, 132],
        "chicken": [62, 74, 131],
        "cow": [59, 68, 117],
        "crab": [60, 71, 129],
        "crocodile": [62, 77, 143],
        "deer": [61, 71, 128],
        "dog": [73, 84, 139],
        "dolphin": [67, 80, 148],
        "donkey": [78, 88, 143],
        "duck": [70, 79, 128],
        "elephant": [61, 75, 137],
        "fish": [61, 74, 134],
        "fox": [69, 79, 142],
        "frog": [59, 65, 115],
        "giraffe": [63, 73, 133],
        "hedgehog": [61, 69, 123],
        "hippo": [60, 74, 137],
        "horse": [74, 85, 142],
        "ladybug": [63, 75, 133],
        "lion": [53, 67, 122],
        "lizard": [46, 72, 155],
        "monkey": [59, 74, 137],
        "mouflon": [41, 60, 132],
        "octopus": [60, 72, 133],
        "owl": [62, 70, 123],
        "parrot": [63, 73, 133],
        "penguin": [60, 70, 123],
        "pig": [71, 80, 132],
        "rabbit": [72, 82, 134],
        "shark": [58, 72, 133],
        "sheep": [60, 68, 119],
        "snake": [64, 78, 141],
        "squirrel": [62, 70, 126],
        "tiger": [62, 75, 132],
        "turtle": [64, 72, 128],
        "whale": [60, 74, 138],
        "wolf": [59, 67, 122],
        "zebra": [58, 70, 123],
    };

    const rightFacingMedians = {
        "bat": [48, 63, 123],
        "cow": [42, 60, 145],
        "deer": [50, 67, 126],
        "dog": [51, 68, 144],
        "donkey": [53, 66, 125],
        "duck": [42, 66, 135],
        "fox": [42, 60, 129],
        "frog": [45, 64, 126],
        "owl-jump": [59, 67, 123],
        "owl": [46, 61, 116],
        "rabbit": [50, 64, 138],
        "sheep": [47, 62, 132],
    };

    const mascotMedians = {
        "owl": [51, 65, 122],
        "owl-flight": [59, 66, 122],
        "bear": [55, 67, 124],
        "bear-victory": [63, 73, 123],
        "octopus-surprised": [55, 75, 148],
        "octopus-victory": [63, 79, 151],
    };

    const filterDefinitions = [];
    const cssRules = [];
    const pathFilters = new Map();
    const profileFilters = new Map();
    const drawingSources = new WeakMap();

    function registerColor(paths, source, target) {
        const key = source.join(',') + '>' + target.join(',');
        let id = profileFilters.get(key);
        if (!id) {
            id = 'mandria-blue-' + profileFilters.size;
            profileFilters.set(key, id);
            const [red, green, blue] = source.map((value, channel) =>
                Math.log(target[channel] / 255) / Math.log(value / 255)
            );

            // Select the saturated cobalt material without recoloring the muted token bases,
            // warm ivory details or amber eyes. Gamma curves retain the original light and shadow.
            filterDefinitions.push(`
                <filter id="${id}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">
                    <feColorMatrix in="SourceGraphic" type="matrix"
                        values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -20.12 0 14.17 0 -0.22" result="redMask"/>
                    <feColorMatrix in="SourceGraphic" type="matrix"
                        values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 -17.28 14.17 0 -0.22" result="greenMask"/>
                    <feComposite in="redMask" in2="greenMask" operator="in" result="blueMask"/>
                    <feComponentTransfer in="SourceGraphic" result="grade">
                        <feFuncR type="gamma" amplitude="1" exponent="${red}" offset="0"/>
                        <feFuncG type="gamma" amplitude="1" exponent="${green}" offset="0"/>
                        <feFuncB type="gamma" amplitude="1" exponent="${blue}" offset="0"/>
                    </feComponentTransfer>
                    <feComposite in="grade" in2="blueMask" operator="in" result="blueGrade"/>
                    <feComposite in="SourceGraphic" in2="blueMask" operator="out" result="otherColors"/>
                    <feComposite in="blueGrade" in2="otherColors" operator="arithmetic" k2="1" k3="1"/>
                </filter>`);
        }

        for (const path of paths) {
            const filter = `url(#${id})`;
            pathFilters.set(path, filter);
            cssRules.push(`img[src$="${path}"] { filter: ${filter};${path.startsWith('assets/cover/levels/') ? ` --cover-color-filter: ${filter};` : ''} }`);
        }
    }

    for (const [id, source] of Object.entries(tokenMedians)) {
        registerColor(['assets/ceramic-tokens/' + id + '.png'], source, ceramicBlue);
    }

    // Cover figures are independent from their permanently mounted ceramic plates.
    // Use their measured source colors so a head reaction never changes the cobalt.
    const coverFigureMedians = {
        dog: [59, 76, 152], chicken: [46, 63, 139], fox: [56, 70, 135],
        bat: [53, 65, 123], owl: [47, 64, 121], bear: [48, 67, 126],
        tiger: [36, 60, 133], elephant: [40, 62, 136], butterfly: [41, 63, 134],
        crab: [45, 65, 133], octopus: [47, 69, 143]
    };
    for (const [id, source] of Object.entries(coverFigureMedians)) {
        const path = 'assets/cover/figures/' + id;
        registerColor([path + '.png', path + '-body.png', path + '-head.png'], source, ceramicBlue);
    }
    const coverJumpMedians = { owl: [50, 65, 122], bear: [53, 67, 120], octopus: [61, 78, 140] };
    for (const [id, source] of Object.entries(coverJumpMedians)) {
        registerColor(['assets/cover/levels/' + id + '-jump.png'], source, ceramicBlue);
    }
    for (const [id, source] of Object.entries(jumpMedians)) {
        registerColor(['assets/match-effects/jumps/' + id + '.webp'], source, ceramicBlue);
    }
    for (const [id, source] of Object.entries(rightFacingMedians)) {
        registerColor(['assets/recap/right-facing/' + id + '.webp'], source, ceramicBlue);
    }
    for (const id of ['owl', 'bear']) {
        const paths = ['calm', 'eyes-half', 'eyes-closed', 'surprised']
            .map(pose => 'assets/recap/' + id + '-' + pose + '.webp');
        registerColor(paths, mascotMedians[id], ceramicBlue);
    }
    registerColor(['assets/recap/owl-flight.webp'], mascotMedians['owl-flight'], ceramicBlue);
    registerColor(['still', 'wave', 'eyes-half', 'eyes-closed']
        .map(pose => 'assets/recap/bear-victory-' + pose + '.webp'), mascotMedians['bear-victory'], ceramicBlue);
    for (const pose of ['surprised', 'victory']) {
        const id = 'octopus-' + pose;
        registerColor(['', '-eyes-half', '-eyes-closed']
            .map(frame => 'assets/recap/' + id + frame + '.webp'), mascotMedians[id], ceramicBlue);
    }

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.position = 'absolute';
    svg.innerHTML = '<defs>' + filterDefinitions.join('') + '</defs>';
    document.body.appendChild(svg);

    const style = document.createElement('style');
    style.textContent = cssRules.join('\n');
    document.head.appendChild(style);

    window.MANDRIA_CERAMIC_COLOR = {
        forDrawing(image) {
            const src = image.getAttribute('src') || '';
            const assetPath = src.slice(src.lastIndexOf('assets/'));
            const filter = pathFilters.get(assetPath);
            if (!filter || !image.naturalWidth) return image;
            if (drawingSources.has(image)) return drawingSources.get(image);

            // Cache the corrected canvas once per source. Avoid running SVG filters for every
            // orb on every animation frame, particularly on mobile devices.
            const corrected = document.createElement('canvas');
            corrected.width = image.naturalWidth;
            corrected.height = image.naturalHeight;
            const context = corrected.getContext('2d');
            context.filter = filter;
            context.drawImage(image, 0, 0);
            drawingSources.set(image, corrected);
            return corrected;
        }
    };
})();
