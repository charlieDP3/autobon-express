document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('gameCanvas');
    const overlay = document.getElementById('startOverlay');
    const menuBtn = document.getElementById('menuBtn');
    const muteBtn = document.getElementById('muteBtn');

    let selectedVehicle = 'ninja400';
    let selectedVehicleType = 'bike'; // 'bike' or 'car'
    let selectedGun = 'pistol';
    let selectedTime = 'day';
    let customColor = ''; // empty = use default
    let selectedHelmet = 'sport';
    let selectedSuitColor = '';
    let selectedGloveColor = '';
    let selectedDifficulty = 'regular';
    let selectedTireStyle = 'sport';
    let selectedRimStyle = 'spoke';
    let selectedRimColor = '';
    let selectedAccentColor = '';
    let selectedForkColor = '';
    let selectedSecondaryColor = '';
    let selectedWeather = 'clear';
    let selectedBuild = 'average';
    let selectedSkinColor = '#D2956E';
    let selectedHairStyle = 'short';
    let game = null;

    // --- Mute button ---
    if (muteBtn) {
        muteBtn.addEventListener('click', () => {
            if (typeof sound !== 'undefined') {
                if (sound.enabled) {
                    sound.enabled = false;
                    if (sound.masterGain) sound.masterGain.gain.value = 0;
                    muteBtn.textContent = 'Sound: OFF';
                    muteBtn.classList.add('muted');
                } else {
                    sound.enabled = true;
                    if (sound.masterGain) sound.masterGain.gain.value = 0.3;
                    muteBtn.textContent = 'Sound: ON';
                    muteBtn.classList.remove('muted');
                }
            }
        });
    }

    // --- Tab system ---
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabPanels = document.querySelectorAll('.tab-panel');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof sound !== 'undefined') sound.playClick();
            tabBtns.forEach(b => b.classList.remove('active'));
            tabPanels.forEach(p => p.classList.remove('active'));
            btn.classList.add('active');
            const panel = document.getElementById(btn.dataset.tab);
            if (panel) panel.classList.add('active');
        });
    });

    function returnToMenu() {
        if (game) {
            game.running = false;
            if (typeof sound !== 'undefined') sound.stopEngine();
            game = null;
        }
        menuBtn.classList.add('hidden');
        overlay.classList.remove('hidden');
    }

    // --- Helper: darken a hex color ---
    function darkenColor(hex, factor) {
        hex = hex.replace('#', '');
        const r = Math.max(0, Math.round(parseInt(hex.substring(0, 2), 16) * factor));
        const g = Math.max(0, Math.round(parseInt(hex.substring(2, 4), 16) * factor));
        const b = Math.max(0, Math.round(parseInt(hex.substring(4, 6), 16) * factor));
        return '#' + r.toString(16).padStart(2, '0') + g.toString(16).padStart(2, '0') + b.toString(16).padStart(2, '0');
    }

    // --- Color palette ---
    const colorSwatches = document.querySelectorAll('.color-swatch');
    colorSwatches.forEach(swatch => {
        swatch.addEventListener('click', () => {
            if (typeof sound !== 'undefined') sound.playClick();
            colorSwatches.forEach(s => s.classList.remove('selected'));
            swatch.classList.add('selected');
            customColor = swatch.dataset.color || '';

            // Update the vehicle button swatch preview
            const activeVehicleBtn = document.querySelector('.bike-btn.selected, .car-btn.selected');
            if (activeVehicleBtn && customColor) {
                const sw = activeVehicleBtn.querySelector('.bike-swatch');
                if (sw) sw.style.background = customColor;
            }
        });
    });

    // --- Bike selection ---
    const bikeBtns = document.querySelectorAll('.bike-btn');
    const carBtns = document.querySelectorAll('.car-btn');

    bikeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof sound !== 'undefined') sound.playClick();
            bikeBtns.forEach(b => {
                b.classList.remove('selected');
                b.style.borderColor = '';
                b.style.boxShadow = '';
                // Reset swatch to default
                const sw = b.querySelector('.bike-swatch');
                if (sw && BIKES[b.dataset.bike]) sw.style.background = BIKES[b.dataset.bike].frameColor;
            });
            carBtns.forEach(b => {
                b.classList.remove('selected');
                b.style.borderColor = '';
                b.style.boxShadow = '';
                const sw = b.querySelector('.bike-swatch');
                if (sw && CARS[b.dataset.car]) sw.style.background = CARS[b.dataset.car].bodyColor;
            });
            btn.classList.add('selected');
            selectedVehicle = btn.dataset.bike;
            selectedVehicleType = 'bike';
            const color = customColor || BIKES[selectedVehicle].frameColor;
            btn.style.borderColor = color;
            btn.style.boxShadow = `0 0 15px ${color}40`;
            // Apply custom color preview to swatch
            if (customColor) {
                const sw = btn.querySelector('.bike-swatch');
                if (sw) sw.style.background = customColor;
            }
        });
    });

    // --- Car selection ---
    carBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof sound !== 'undefined') sound.playClick();
            carBtns.forEach(b => {
                b.classList.remove('selected');
                b.style.borderColor = '';
                b.style.boxShadow = '';
                const sw = b.querySelector('.bike-swatch');
                if (sw && CARS[b.dataset.car]) sw.style.background = CARS[b.dataset.car].bodyColor;
            });
            bikeBtns.forEach(b => {
                b.classList.remove('selected');
                b.style.borderColor = '';
                b.style.boxShadow = '';
                const sw = b.querySelector('.bike-swatch');
                if (sw && BIKES[b.dataset.bike]) sw.style.background = BIKES[b.dataset.bike].frameColor;
            });
            btn.classList.add('selected');
            selectedVehicle = btn.dataset.car;
            selectedVehicleType = 'car';
            const color = customColor || CARS[selectedVehicle].bodyColor;
            btn.style.borderColor = color;
            btn.style.boxShadow = `0 0 15px ${color}40`;
            if (customColor) {
                const sw = btn.querySelector('.bike-swatch');
                if (sw) sw.style.background = customColor;
            }
        });
    });

    // --- Gun selection ---
    const gunBtns = document.querySelectorAll('.gun-btn');
    gunBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof sound !== 'undefined') sound.playClick();
            gunBtns.forEach(b => {
                b.classList.remove('selected');
                b.style.borderColor = '';
                b.style.boxShadow = '';
            });
            btn.classList.add('selected');
            selectedGun = btn.dataset.gun;
            const color = GUNS[selectedGun].color;
            btn.style.borderColor = color;
            btn.style.boxShadow = `0 0 15px ${color}40`;
        });
    });

    // --- Time of day selection ---
    const timeBtns = document.querySelectorAll('.time-btn');
    timeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof sound !== 'undefined') sound.playClick();
            timeBtns.forEach(b => {
                b.classList.remove('selected');
                b.style.borderColor = '';
                b.style.boxShadow = '';
            });
            btn.classList.add('selected');
            selectedTime = btn.dataset.time;
        });
    });

    // --- Helmet selection ---
    const helmetBtns = document.querySelectorAll('.helmet-btn');
    helmetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof sound !== 'undefined') sound.playClick();
            helmetBtns.forEach(b => {
                b.classList.remove('selected');
                b.style.borderColor = '';
                b.style.boxShadow = '';
            });
            btn.classList.add('selected');
            selectedHelmet = btn.dataset.helmet;
        });
    });

    // --- Suit color selection ---
    const suitSwatches = document.querySelectorAll('.suit-swatch');
    suitSwatches.forEach(swatch => {
        swatch.addEventListener('click', () => {
            if (typeof sound !== 'undefined') sound.playClick();
            suitSwatches.forEach(s => s.classList.remove('selected'));
            swatch.classList.add('selected');
            selectedSuitColor = swatch.dataset.suit || '';
        });
    });

    // --- Glove color selection ---
    const gloveSwatches = document.querySelectorAll('.glove-swatch');
    gloveSwatches.forEach(swatch => {
        swatch.addEventListener('click', () => {
            if (typeof sound !== 'undefined') sound.playClick();
            gloveSwatches.forEach(s => s.classList.remove('selected'));
            swatch.classList.add('selected');
            selectedGloveColor = swatch.dataset.glove || '';
        });
    });

    // --- Map selection starts the game ---
    const mapBtns = document.querySelectorAll('.map-btn');
    mapBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof sound !== 'undefined') sound.playClick();
            if (game && game.running) return;
            const mapMode = btn.dataset.map;
            const gunId = (mapMode === 'zombie' || mapMode === 'cyborg') ? selectedGun : null;
            const cc = customColor || null;
            const styleOpts = { helmet: selectedHelmet, suitColor: selectedSuitColor, gloveColor: selectedGloveColor, tireStyle: selectedTireStyle, rimStyle: selectedRimStyle, rimColor: selectedRimColor, forkColor: selectedForkColor, secondaryColor: selectedSecondaryColor, build: selectedBuild, skinColor: selectedSkinColor, hairStyle: selectedHairStyle };
            game = new Game(canvas, mapMode, selectedVehicle, gunId, selectedTime, cc, styleOpts, selectedDifficulty, selectedWeather);
            overlay.classList.add('hidden');
            menuBtn.classList.remove('hidden');
            game.start();
        });
    });

    // --- Quick Play button for cars (auto-starts freeride) ---
    const quickPlayBtn = document.getElementById('carQuickPlay');
    if (quickPlayBtn) {
        quickPlayBtn.addEventListener('click', () => {
            if (game && game.running) return;
            if (selectedVehicleType !== 'car') return;
            const cc = customColor || null;
            const styleOpts = { helmet: selectedHelmet, suitColor: selectedSuitColor, gloveColor: selectedGloveColor, tireStyle: selectedTireStyle, rimStyle: selectedRimStyle, rimColor: selectedRimColor, forkColor: selectedForkColor, secondaryColor: selectedSecondaryColor, build: selectedBuild, skinColor: selectedSkinColor, hairStyle: selectedHairStyle };
            game = new Game(canvas, 'freeride', selectedVehicle, null, selectedTime, cc, styleOpts, selectedDifficulty, selectedWeather);
            overlay.classList.add('hidden');
            menuBtn.classList.remove('hidden');
            game.start();
        });
    }

    // Menu button returns to start screen
    menuBtn.addEventListener('click', returnToMenu);

    // Escape key also returns to menu
    window.addEventListener('keydown', (e) => {
        if (e.code === 'Escape' && game && game.running) {
            e.preventDefault();
            returnToMenu();
        }
    });

    // --- Difficulty selection ---
    const diffBtns = document.querySelectorAll('.diff-btn');
    diffBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof sound !== 'undefined') sound.playClick();
            diffBtns.forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            selectedDifficulty = btn.dataset.difficulty;
        });
    });

    // --- Tire style selection ---
    const tireBtns = document.querySelectorAll('.tire-btn');
    tireBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof sound !== 'undefined') sound.playClick();
            tireBtns.forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            selectedTireStyle = btn.dataset.tire;
        });
    });

    // --- Rim style selection ---
    const rimBtns = document.querySelectorAll('.rim-btn');
    rimBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof sound !== 'undefined') sound.playClick();
            rimBtns.forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            selectedRimStyle = btn.dataset.rim;
        });
    });

    // --- Rim color selection ---
    const rimSwatches = document.querySelectorAll('.rim-swatch');
    rimSwatches.forEach(swatch => {
        swatch.addEventListener('click', () => {
            if (typeof sound !== 'undefined') sound.playClick();
            rimSwatches.forEach(s => s.classList.remove('selected'));
            swatch.classList.add('selected');
            selectedRimColor = swatch.dataset.rimcolor || '';
        });
    });

    // --- Accent color selection ---
    const accentSwatches = document.querySelectorAll('.accent-swatch');
    accentSwatches.forEach(swatch => {
        swatch.addEventListener('click', () => {
            if (typeof sound !== 'undefined') sound.playClick();
            accentSwatches.forEach(s => s.classList.remove('selected'));
            swatch.classList.add('selected');
            selectedAccentColor = swatch.dataset.accent || '';
        });
    });

    // --- Fork color selection ---
    const forkSwatches = document.querySelectorAll('.fork-swatch');
    forkSwatches.forEach(swatch => {
        swatch.addEventListener('click', () => {
            if (typeof sound !== 'undefined') sound.playClick();
            forkSwatches.forEach(s => s.classList.remove('selected'));
            swatch.classList.add('selected');
            selectedForkColor = swatch.dataset.fork || '';
        });
    });

    // --- Secondary frame color selection ---
    const secondarySwatches = document.querySelectorAll('.secondary-swatch');
    secondarySwatches.forEach(swatch => {
        swatch.addEventListener('click', () => {
            if (typeof sound !== 'undefined') sound.playClick();
            secondarySwatches.forEach(s => s.classList.remove('selected'));
            swatch.classList.add('selected');
            selectedSecondaryColor = swatch.dataset.secondary || '';
        });
    });

    // --- Weather selection ---
    const weatherBtns = document.querySelectorAll('.weather-btn');
    weatherBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof sound !== 'undefined') sound.playClick();
            weatherBtns.forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            selectedWeather = btn.dataset.weather;
        });
    });

    // --- Character Build selection ---
    const buildBtns = document.querySelectorAll('.build-btn');
    buildBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof sound !== 'undefined') sound.playClick();
            buildBtns.forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            selectedBuild = btn.dataset.build;
        });
    });

    // --- Skin color selection ---
    const skinSwatches = document.querySelectorAll('.skin-swatch');
    skinSwatches.forEach(swatch => {
        swatch.addEventListener('click', () => {
            if (typeof sound !== 'undefined') sound.playClick();
            skinSwatches.forEach(s => s.classList.remove('selected'));
            swatch.classList.add('selected');
            selectedSkinColor = swatch.dataset.skin || '#D2956E';
        });
    });

    // --- Hair style selection ---
    const hairBtns = document.querySelectorAll('.hair-btn');
    hairBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof sound !== 'undefined') sound.playClick();
            hairBtns.forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            selectedHairStyle = btn.dataset.hair;
        });
    });

    // --- Fullscreen toggle ---
    const fullscreenBtn = document.getElementById('fullscreenBtn');
    if (fullscreenBtn) {
        fullscreenBtn.addEventListener('click', () => {
            if (document.fullscreenElement) {
                document.exitFullscreen();
            } else {
                document.documentElement.requestFullscreen();
            }
        });
    }

    // --- Mobile Touch Controls ---
    const touchControls = document.getElementById('touchControls');
    const touchBtns = document.querySelectorAll('.touch-btn');

    function showTouchControls() {
        if (InputHandler.isMobile() && touchControls) {
            touchControls.classList.add('active');
        }
    }

    function hideTouchControls() {
        if (touchControls) {
            touchControls.classList.remove('active');
        }
    }

    // Wire each touch button to simulate keyboard input
    touchBtns.forEach(btn => {
        const keyCode = btn.dataset.key;

        btn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            btn.classList.add('pressed');
            if (game && game.input) {
                game.input.simulateKeyDown(keyCode);
            }
        }, { passive: false });

        btn.addEventListener('touchend', (e) => {
            e.preventDefault();
            btn.classList.remove('pressed');
            if (game && game.input) {
                game.input.simulateKeyUp(keyCode);
            }
        }, { passive: false });

        btn.addEventListener('touchcancel', (e) => {
            btn.classList.remove('pressed');
            if (game && game.input) {
                game.input.simulateKeyUp(keyCode);
            }
        });
    });

    // Auto show/hide touch controls based on game state
    // When overlay is hidden (game running) → show touch controls
    // When overlay is visible (menu) → hide touch controls
    const overlayObserver = new MutationObserver(() => {
        if (overlay.classList.contains('hidden') && game && game.running) {
            showTouchControls();
        } else {
            hideTouchControls();
        }
    });
    overlayObserver.observe(overlay, { attributes: true, attributeFilter: ['class'] });
});
