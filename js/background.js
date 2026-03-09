class Background {
    constructor(mapMode) {
        this.mapMode = mapMode || 'street';

        // Per-map background configuration overrides
        const MAP_BG_CONFIG = {
            // street / city / freeride: use defaults (no overrides needed)
            highway: {
                buildingCount: 10,
                treeCount: 3,
            },
            ramppark: {
                buildingPalette: ['#888888', '#777777', '#999999'],
            },
            skatepark: {
                buildingPalette: ['#888888', '#777777', '#999999'],
            },
            megaramps: {
                buildingPalette: ['#888888', '#777777', '#999999'],
            },
            desert: {
                skyTop: '#FFE4B5',
                skyBottom: '#FFD700',
                roadColor: '#C2A060',
                treePalette: ['#8B7D3C', '#A08F4C'],
                buildingCount: 0,
                mountainColors: ['#D2B48C', '#C4A882', '#B8A070'],
            },
            mountain: {
                skyTop: '#6BA3D6',
                skyBottom: '#B8D4E8',
                treePalette: ['#1B5E20', '#2E7D32', '#1B8A1B'],
                buildingCount: 0,
                mountainColors: ['#5A5A5A', '#6B6B6B', '#4A4A4A'],
            },
            forest: {
                skyTop: '#3E8E41',
                skyBottom: '#81C784',
                treeCount: 50,
                buildingCount: 0,
                mountainColors: ['#2E7D32', '#388E3C', '#43A047'],
            },
            beach: {
                skyTop: '#66CCFF',
                skyBottom: '#99DDFF',
                roadColor: '#E8D5A5',
                treePalette: ['#228B22', '#006400'],
                buildingCount: 0,
                mountainColors: ['#F5E6D3', '#EAD8C0'],
            },
            arctic: {
                skyTop: '#D0E8F5',
                skyBottom: '#E8F0F8',
                roadColor: '#B8C8D8',
                treePalette: [],
                buildingCount: 0,
                mountainColors: ['#E0E8F0', '#D0D8E5', '#C0D0E0'],
            },
            snow: {
                skyTop: '#C8D8E8',
                skyBottom: '#E0E8F0',
                roadColor: '#A0B0C0',
                treePalette: ['#1B4332', '#2D5A3F', '#1A3A2A'],
                buildingCount: 0,
                treeCount: 30,
                mountainColors: ['#D8E0E8', '#C8D4E0', '#B8C8D8'],
            },
            junkyard: {
                skyTop: '#6B5B4A',
                skyBottom: '#8B7B6A',
                treePalette: ['#5A4A3A', '#6B5B4A'],
                buildingPalette: ['#7A6A5A', '#6B5B4A'],
                mountainColors: ['#5A4A3A', '#6B5B4A'],
            },
            volcano: {
                skyTop: '#4A1A0A',
                skyBottom: '#8B2500',
                roadColor: '#3A3A3A',
                treePalette: [],
                buildingCount: 0,
                mountainColors: ['#2A0A0A', '#3A1A0A', '#4A2A1A'],
            },
            rooftop: {
                skyTop: '#4A6A8A',
                skyBottom: '#6B8AAA',
                buildingCount: 12,
                treeCount: 0,
                buildingPalette: ['#556677', '#667788', '#445566', '#778899'],
            },
            offroad: {
                skyTop: '#87A96B',
                skyBottom: '#A8C98A',
                roadColor: '#8B7355',
                buildingCount: 0,
                treePalette: ['#5B8C3E', '#4A7A2E', '#6B9C4E'],
                mountainColors: ['#8B7355', '#7A6244', '#6B5133'],
            },
            zombie: {
                skyTop: '#1A0A0A',
                skyBottom: '#3A1A1A',
                roadColor: '#333333',
                treePalette: ['#2A1A1A', '#3A2A1A'],
                buildingPalette: ['#2A2A2A', '#3A3A3A'],
                cloudColor: '#4A2A2A',
            },
            cyborg: {
                skyTop: '#0A0A2A',
                skyBottom: '#1A1A4A',
                roadColor: '#2A2A3A',
                buildingPalette: ['#3A3A5A', '#4A4A6A', '#2A2A4A'],
                cloudColor: '#3A3A5A',
                treePalette: ['#2A3A5A', '#3A4A6A'],
            },
            swamp: {
                skyTop: '#3A4A2A',
                skyBottom: '#5A6A3A',
                roadColor: '#4A5A30',
                treePalette: ['#2E4A1A', '#3A5A2A', '#4A6A3A'],
                buildingCount: 0,
                mountainColors: ['#3A4A2A', '#4A5A3A'],
            },
            space: {
                skyTop: '#000011',
                skyBottom: '#000022',
                roadColor: '#222233',
                treePalette: [],
                buildingCount: 0,
                mountainColors: ['#1A1A2A', '#2A2A3A'],
                cloudColor: '#111122',
            },
            neon: {
                skyTop: '#0A001A',
                skyBottom: '#1A0033',
                roadColor: '#1A1A2A',
                buildingPalette: ['#2A0A4A', '#1A0A3A', '#3A1A5A'],
                treePalette: ['#0A3A1A', '#1A4A2A'],
                cloudColor: '#2A1A3A',
            },
            loopdeloop: {
                skyTop: '#2A1A4A',
                skyBottom: '#4A2A6A',
                roadColor: '#3A3A4A',
                buildingPalette: ['#4A3A5A', '#5A4A6A', '#3A2A4A'],
                treePalette: ['#2A4A3A', '#3A5A4A'],
                cloudColor: '#4A3A5A',
            },
        };

        const cfg = MAP_BG_CONFIG[this.mapMode] || {};

        // Store map-specific overrides for use in draw methods
        this.mapSkyTop = cfg.skyTop || null;
        this.mapSkyBottom = cfg.skyBottom || null;
        this.roadColor = cfg.roadColor || null;
        this.mapCloudColor = cfg.cloudColor || null;

        // Generate elements using config counts/palettes with fallbacks to defaults
        const treeCount = cfg.treeCount !== undefined ? cfg.treeCount : 25;
        const buildingCount = cfg.buildingCount !== undefined ? cfg.buildingCount : 12;
        const treePalette = cfg.treePalette !== undefined ? cfg.treePalette : null;
        const buildingPalette = cfg.buildingPalette || null;
        const mountainColors = cfg.mountainColors || null;

        this.clouds = this.generateClouds(15);
        this.mountains = this.generateMountains(8, mountainColors);
        this.buildings = this.generateBuildings(buildingCount, buildingPalette);
        this.trees = this.generateTrees(treeCount, treePalette);
        this.timePreset = TIME_PRESETS.day;
        this.stars = [];
        this.time = 0;
        this._colorCache = {};
        this._currentCameraX = 0;
    }

    setTime(presetName) {
        this.timePreset = TIME_PRESETS[presetName] || TIME_PRESETS.day;
        if (this.timePreset.stars) {
            this.stars = [];
            const starColors = ['#FFFFFF', '#AACCFF', '#FFEEAA'];
            for (let i = 0; i < 150; i++) {
                // 80% white, 10% pale blue, 10% warm yellow
                let colorIndex = 0;
                const roll = Math.random();
                if (roll > 0.9) {
                    colorIndex = 2;
                } else if (roll > 0.8) {
                    colorIndex = 1;
                }
                this.stars.push({
                    x: Math.random() * CANVAS_WIDTH * 3,
                    y: Math.random() * (GROUND_SCREEN_Y - 40),
                    size: 0.5 + Math.random() * 2,
                    brightness: 0.3 + Math.random() * 0.7,
                    twinkleSpeed: 1.5 + Math.random() * 3.5,
                    colorIndex: colorIndex,
                    color: starColors[colorIndex],
                });
            }
        }
    }

    generateClouds(count) {
        const clouds = [];
        for (let i = 0; i < count; i++) {
            clouds.push({
                x: i * 300 + (Math.random() - 0.5) * 200,
                y: 30 + Math.random() * 120,
                width: 60 + Math.random() * 80,
                height: 25 + Math.random() * 20,
                opacity: 0.5 + Math.random() * 0.4,
                driftSpeed: 2 + Math.random() * 3,
                driftOffset: 0,
            });
        }
        return clouds;
    }

    generateMountains(count, colorPalette) {
        const mts = [];
        for (let i = 0; i < count; i++) {
            // Generate 3-5 ridge offsets for jagged ridgeline
            const ridgeCount = 3 + Math.floor(Math.random() * 3);
            const ridgeOffsets = [];
            for (let r = 0; r < ridgeCount; r++) {
                ridgeOffsets.push({
                    pos: (r + 1) / (ridgeCount + 1), // evenly spaced 0..1 across width
                    height: 0.5 + Math.random() * 0.5, // height multiplier relative to peak
                });
            }
            // Use map-specific mountain colors if provided, otherwise default HSL
            const color = colorPalette && colorPalette.length > 0
                ? colorPalette[Math.floor(Math.random() * colorPalette.length)]
                : `hsl(210, ${10 + Math.random() * 15}%, ${40 + Math.random() * 15}%)`;
            mts.push({
                x: i * 400 + (Math.random() - 0.5) * 150,
                width: 200 + Math.random() * 200,
                height: 80 + Math.random() * 100,
                color: color,
                ridgeOffsets: ridgeOffsets,
                index: i,
            });
        }
        return mts;
    }

    generateBuildings(count, colorPalette) {
        const bldgs = [];
        const palette = colorPalette || COLORS.buildingPalette;
        for (let i = 0; i < count; i++) {
            const w = 40 + Math.random() * 50;
            const h = 60 + Math.random() * 120;
            const winGap = 12;
            const cols = Math.floor(w / winGap) - 1;
            const rows = Math.floor(h / winGap) - 1;
            // Generate window mask: ~70% lit
            const totalWindows = cols * rows;
            const windowMask = [];
            for (let j = 0; j < totalWindows; j++) {
                windowMask.push(Math.random() < 0.7);
            }
            // Rooftop type: 0=none(40%), 1=AC unit(35%), 2=water tank(25%)
            let rooftopType = 0;
            const roofRoll = Math.random();
            if (roofRoll > 0.75) {
                rooftopType = 2;
            } else if (roofRoll > 0.4) {
                rooftopType = 1;
            }
            bldgs.push({
                x: i * 200 + (Math.random() - 0.5) * 80,
                width: w,
                height: h,
                color: palette[Math.floor(Math.random() * palette.length)],
                windows: Math.floor(2 + Math.random() * 4),
                windowMask: windowMask,
                rooftopType: rooftopType,
            });
        }
        return bldgs;
    }

    generateTrees(count, colorPalette) {
        const trees = [];
        const palette = colorPalette !== null && colorPalette !== undefined ? colorPalette : COLORS.treePalette;
        if (palette.length === 0) return trees;
        for (let i = 0; i < count; i++) {
            // Shape: 0=round(50%), 1=tall oval(30%), 2=wide spread(20%)
            let shape = 0;
            const shapeRoll = Math.random();
            if (shapeRoll > 0.8) {
                shape = 2;
            } else if (shapeRoll > 0.5) {
                shape = 1;
            }
            trees.push({
                x: i * 120 + (Math.random() - 0.5) * 50,
                trunkHeight: 20 + Math.random() * 25,
                trunkWidth: 6 + Math.random() * 6,
                canopyRadius: 15 + Math.random() * 15,
                color: palette[Math.floor(Math.random() * palette.length)],
                shape: shape,
            });
        }
        return trees;
    }

    draw(ctx, camera, time, weather) {
        this.time = time || 0;
        this._currentCameraX = camera.x;
        const margin = camera.zoom < 1
            ? Math.ceil(CANVAS_WIDTH * (1 / camera.zoom - 1) / 2) + 100
            : 0;
        this.drawSky(ctx, margin);
        this.drawSun(ctx);
        this.drawClouds(ctx, camera);
        this.drawMountains(ctx, camera);
        this.drawBuildings(ctx, camera);
        this.drawTrees(ctx, camera);
        this.drawRoad(ctx, camera, margin);

        // Weather particles
        if (weather && weather !== 'clear') {
            this.drawWeather(ctx, camera, time, weather);
        }
    }

    drawWeather(ctx, camera, time, weather) {
        switch (weather) {
            case 'rain': this._drawRain(ctx, time); break;
            case 'snow': this._drawSnow(ctx, time); break;
            case 'fog': this._drawFog(ctx); break;
            case 'storm': this._drawRain(ctx, time); this._drawLightning(ctx, time); break;
            case 'sandstorm': this._drawSandstorm(ctx, time); break;
            case 'hail': this._drawHail(ctx, time); break;
            case 'blizzard': this._drawSnow(ctx, time); this._drawBlizzard(ctx, time); break;
            case 'heatwave': this._drawHeatwave(ctx, time); break;
            case 'ash': this._drawAsh(ctx, time); break;
        }
    }

    _drawRain(ctx, time) {
        ctx.save();

        // Subtle blue-tinted overlay for rainy atmosphere
        ctx.fillStyle = 'rgba(30, 50, 90, 0.10)';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // Rain drops with varying thickness and speed for depth
        for (let i = 0; i < 350; i++) {
            const seed = i * 7.31;
            // Depth layer: 0 = far/slow/thin, 1 = mid, 2 = near/fast/thick
            const layer = i % 3;
            const speedMult = layer === 0 ? 0.6 : layer === 1 ? 1.0 : 1.5;
            const widthMult = layer === 0 ? 0.8 : layer === 1 ? 1.5 : 2.5;
            const lengthMult = layer === 0 ? 0.7 : layer === 1 ? 1.0 : 1.4;
            const alphaMult = layer === 0 ? 0.3 : layer === 1 ? 0.5 : 0.7;

            const x = ((seed * 137.5 + time * 250 * speedMult) % (CANVAS_WIDTH + 100)) - 50;
            const y = ((seed * 91.3 + time * 1100 * speedMult) % (CANVAS_HEIGHT + 60)) - 30;
            const dropLen = 22 * lengthMult;

            ctx.strokeStyle = `rgba(180, 220, 255, ${alphaMult})`;
            ctx.lineWidth = widthMult;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x - 5 * lengthMult, y + dropLen);
            ctx.stroke();

            // Splash effects when rain hits near ground level
            const dropBottom = y + dropLen;
            if (dropBottom >= GROUND_SCREEN_Y - 5 && dropBottom <= GROUND_SCREEN_Y + 10) {
                const splashX = x - 5 * lengthMult;
                const splashY = GROUND_SCREEN_Y;
                ctx.strokeStyle = `rgba(180, 220, 255, ${alphaMult * 0.6})`;
                ctx.lineWidth = 0.8;
                // Left splash arc
                ctx.beginPath();
                ctx.arc(splashX, splashY, 3 + layer, Math.PI, Math.PI * 1.75, false);
                ctx.stroke();
                // Right splash arc
                ctx.beginPath();
                ctx.arc(splashX, splashY, 2 + layer, Math.PI * 1.25, Math.PI * 2, false);
                ctx.stroke();
                // Tiny splash dot
                ctx.fillStyle = `rgba(200, 230, 255, ${alphaMult * 0.4})`;
                ctx.beginPath();
                ctx.arc(splashX, splashY - 1, 1, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Darker rain overlay
        ctx.fillStyle = 'rgba(40, 50, 70, 0.12)';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        ctx.restore();
    }

    _drawSnow(ctx, time) {
        ctx.save();
        for (let i = 0; i < 150; i++) {
            const seed = i * 13.7;
            const x = ((seed * 97.1 + time * 25 + Math.sin(time * 0.6 + seed) * 50) % (CANVAS_WIDTH + 40)) - 20;
            const y = ((seed * 53.9 + time * 50) % (CANVAS_HEIGHT + 20)) - 10;
            const r = 1.5 + (seed % 3);
            ctx.fillStyle = `rgba(255, 255, 255, ${0.5 + (seed % 4) * 0.1})`;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        }
        // Light haze overlay
        ctx.fillStyle = 'rgba(220, 230, 245, 0.08)';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        ctx.restore();
    }

    _drawFog(ctx) {
        ctx.save();

        // Thicker, more opaque fog gradient for greater visibility reduction
        const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
        grad.addColorStop(0, 'rgba(190, 195, 210, 0.25)');
        grad.addColorStop(0.25, 'rgba(195, 200, 215, 0.45)');
        grad.addColorStop(0.5, 'rgba(200, 205, 218, 0.6)');
        grad.addColorStop(0.75, 'rgba(200, 205, 215, 0.7)');
        grad.addColorStop(1, 'rgba(195, 200, 210, 0.75)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // Simulated blur: multiple semi-transparent overlapping rectangles
        // at slightly offset positions to create a soft haze
        for (let pass = 0; pass < 5; pass++) {
            const offsetX = (pass - 2) * 3;
            const offsetY = (pass - 2) * 2;
            ctx.fillStyle = 'rgba(200, 205, 215, 0.06)';
            ctx.fillRect(offsetX, offsetY, CANVAS_WIDTH, CANVAS_HEIGHT);
        }

        // Floating fog wisps - horizontal cloud-like shapes that drift slowly
        const time = this.time || 0;
        ctx.fillStyle = 'rgba(210, 215, 225, 0.25)';
        for (let i = 0; i < 12; i++) {
            const seed = i * 31.7;
            // Wisps drift slowly horizontally using time
            const wispX = ((seed * 83.1 + time * 12) % (CANVAS_WIDTH + 400)) - 200;
            const wispY = 40 + (seed * 17.3) % (CANVAS_HEIGHT - 80);
            const wispW = 120 + (seed % 150);
            const wispH = 15 + (seed % 20);

            // Each wisp is 3 overlapping ellipses for a soft cloud shape
            ctx.beginPath();
            ctx.ellipse(wispX, wispY, wispW * 0.5, wispH, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(wispX - wispW * 0.25, wispY + 3, wispW * 0.35, wispH * 0.8, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(wispX + wispW * 0.3, wispY - 2, wispW * 0.3, wispH * 0.7, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        // Vignette: darken edges for atmospheric depth
        // Top vignette
        const vigTop = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT * 0.25);
        vigTop.addColorStop(0, 'rgba(0, 0, 0, 0.15)');
        vigTop.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = vigTop;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT * 0.25);

        // Bottom vignette
        const vigBottom = ctx.createLinearGradient(0, CANVAS_HEIGHT * 0.75, 0, CANVAS_HEIGHT);
        vigBottom.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vigBottom.addColorStop(1, 'rgba(0, 0, 0, 0.18)');
        ctx.fillStyle = vigBottom;
        ctx.fillRect(0, CANVAS_HEIGHT * 0.75, CANVAS_WIDTH, CANVAS_HEIGHT * 0.25);

        // Left vignette
        const vigLeft = ctx.createLinearGradient(0, 0, CANVAS_WIDTH * 0.2, 0);
        vigLeft.addColorStop(0, 'rgba(0, 0, 0, 0.12)');
        vigLeft.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = vigLeft;
        ctx.fillRect(0, 0, CANVAS_WIDTH * 0.2, CANVAS_HEIGHT);

        // Right vignette
        const vigRight = ctx.createLinearGradient(CANVAS_WIDTH * 0.8, 0, CANVAS_WIDTH, 0);
        vigRight.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vigRight.addColorStop(1, 'rgba(0, 0, 0, 0.12)');
        ctx.fillStyle = vigRight;
        ctx.fillRect(CANVAS_WIDTH * 0.8, 0, CANVAS_WIDTH * 0.2, CANVAS_HEIGHT);

        ctx.restore();
    }

    _drawLightning(ctx, time) {
        const cycle = time % 4;
        if (cycle < 0.15) {
            ctx.save();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
            ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 3;
            ctx.shadowColor = '#AADDFF';
            ctx.shadowBlur = 15;
            ctx.beginPath();
            let lx = 100 + (Math.sin(time * 100) * 0.5 + 0.5) * 700;
            let ly = 0;
            ctx.moveTo(lx, ly);
            for (let s = 0; s < 10; s++) {
                lx += (Math.random() - 0.5) * 80;
                ly += 25 + Math.random() * 35;
                ctx.lineTo(lx, ly);
            }
            ctx.stroke();
            ctx.shadowBlur = 0;
            ctx.restore();
        }
    }

    _drawSandstorm(ctx, time) {
        ctx.save();

        // Slightly more opaque sand overlay
        ctx.fillStyle = 'rgba(180, 150, 100, 0.35)';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // Main sand particles with varying sizes (300 particles) — blowing right-to-left
        for (let i = 0; i < 300; i++) {
            const seed = i * 11.3;
            // Vary speed per particle for turbulence
            const speedMult = 0.7 + (seed % 5) * 0.15;
            const x = ((seed * 127.7 - time * 500 * speedMult) % (CANVAS_WIDTH + 60) + (CANVAS_WIDTH + 60)) % (CANVAS_WIDTH + 60) - 30;
            const y = ((seed * 71.9 + Math.sin(time + seed) * 30) % CANVAS_HEIGHT);
            // Varying particle sizes: small (1-2), medium (2-3.5), large (3.5-5)
            const sizeClass = i % 5;
            const r = sizeClass < 3 ? 1 + (seed % 2) : sizeClass < 4 ? 2.5 + (seed % 2) : 3.5 + (seed % 2.5);
            const alpha = sizeClass < 3 ? 0.5 : sizeClass < 4 ? 0.6 : 0.7;

            ctx.fillStyle = `rgba(210, 180, 120, ${alpha})`;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        }

        // Horizontal streak lines (sand being blown by wind)
        ctx.strokeStyle = 'rgba(200, 170, 110, 0.3)';
        for (let i = 0; i < 40; i++) {
            const seed = i * 23.7;
            const streakX = ((seed * 97.3 - time * 600) % (CANVAS_WIDTH + 200) + (CANVAS_WIDTH + 200)) % (CANVAS_WIDTH + 200) - 100;
            const streakY = (seed * 47.1) % CANVAS_HEIGHT;
            const streakLen = 30 + (seed % 60);
            ctx.lineWidth = 0.5 + (seed % 2) * 0.5;
            ctx.beginPath();
            ctx.moveTo(streakX, streakY);
            ctx.lineTo(streakX + streakLen, streakY + (Math.sin(seed) * 3));
            ctx.stroke();
        }

        // Larger tumbling debris particles (irregular shapes)
        for (let i = 0; i < 15; i++) {
            const seed = i * 37.9;
            const speedMult = 0.4 + (seed % 3) * 0.2;
            const dx = ((seed * 113.3 - time * 350 * speedMult) % (CANVAS_WIDTH + 120) + (CANVAS_WIDTH + 120)) % (CANVAS_WIDTH + 120) - 60;
            const dy = ((seed * 67.1 + Math.sin(time * 1.5 + seed) * 50) % CANVAS_HEIGHT);
            const size = 5 + (seed % 8);
            const rotation = time * (1.5 + (seed % 3)) + seed;

            ctx.save();
            ctx.translate(dx, dy);
            ctx.rotate(rotation);
            ctx.fillStyle = `rgba(170, 140, 90, ${0.4 + (seed % 3) * 0.1})`;
            // Draw irregular polygon for debris
            ctx.beginPath();
            ctx.moveTo(-size * 0.5, -size * 0.3);
            ctx.lineTo(size * 0.3, -size * 0.5);
            ctx.lineTo(size * 0.5, size * 0.2);
            ctx.lineTo(size * 0.1, size * 0.4);
            ctx.lineTo(-size * 0.4, size * 0.3);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }

        ctx.restore();
    }

    drawSky(ctx, margin) {
        const m = margin || 0;
        const skyTop = this.mapSkyTop || this.timePreset.skyTop;
        const skyBottom = this.mapSkyBottom || this.timePreset.skyBottom;
        const grad = ctx.createLinearGradient(0, -m, 0, GROUND_SCREEN_Y);
        grad.addColorStop(0, skyTop);
        // Third gradient stop at 0.85 for warm horizon blend
        const horizonColor = this._blendHorizonColor(skyTop, skyBottom);
        grad.addColorStop(0.85, horizonColor);
        grad.addColorStop(1, skyBottom);
        ctx.fillStyle = grad;
        ctx.fillRect(-m, -m, CANVAS_WIDTH + m * 2, GROUND_SCREEN_Y + m);

        // Sky texture: subtle horizontal banding for atmospheric depth
        for (let i = 0; i < 8; i++) {
            const bandY = (GROUND_SCREEN_Y / 8) * i;
            const bandH = GROUND_SCREEN_Y / 8;
            // Alternate very faint light and dark bands
            const alpha = (i % 2 === 0) ? 0.015 : 0.01;
            ctx.fillStyle = (i % 2 === 0) ? `rgba(255, 255, 255, ${alpha})` : `rgba(0, 0, 0, ${alpha})`;
            ctx.fillRect(-m, bandY, CANVAS_WIDTH + m * 2, bandH);
        }
    }

    _blendHorizonColor(topColor, bottomColor) {
        // Create a warm-tinted blend between sky colors at the horizon
        // Parse simple color strings and mix with a warm tint
        // Fallback: return a warm-shifted version of the bottom color
        // We overlay a subtle warm tone onto the bottom sky color
        return this._warmShift(bottomColor);
    }

    _warmShift(color) {
        const key = `warm_${color}`;
        if (this._colorCache[key]) return this._colorCache[key];
        const canvas = document.createElement('canvas');
        canvas.width = 1;
        canvas.height = 1;
        const tempCtx = canvas.getContext('2d');
        tempCtx.fillStyle = color;
        tempCtx.fillRect(0, 0, 1, 1);
        const baseData = tempCtx.getImageData(0, 0, 1, 1).data;
        const r = Math.min(255, baseData[0] + 25);
        const g = Math.min(255, baseData[1] + 10);
        const b = Math.max(0, baseData[2] - 10);
        const result = `rgb(${r}, ${g}, ${b})`;
        this._colorCache[key] = result;
        return result;
    }

    drawSun(ctx) {
        const preset = this.timePreset;

        if (preset.stars) {
            this.drawStars(ctx);
            const mx = preset.moonX;
            const my = preset.moonY;
            // Moon glow
            ctx.beginPath();
            ctx.arc(mx, my, 40, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(200, 200, 255, 0.15)';
            ctx.fill();
            // Moon body
            ctx.beginPath();
            ctx.arc(mx, my, 22, 0, Math.PI * 2);
            ctx.fillStyle = '#EEEEFF';
            ctx.fill();
            // Crescent shadow
            ctx.beginPath();
            ctx.arc(mx + 8, my - 3, 18, 0, Math.PI * 2);
            ctx.fillStyle = preset.skyTop;
            ctx.fill();
            return;
        }

        if (!preset.sun) return;

        const sunX = preset.sunX;
        const sunY = preset.sunY;
        const radius = preset.sunRadius;

        // Glow
        ctx.beginPath();
        ctx.arc(sunX, sunY, radius * 1.7, 0, Math.PI * 2);
        ctx.fillStyle = preset.sunGlow;
        ctx.fill();
        // Sun
        ctx.beginPath();
        ctx.arc(sunX, sunY, radius, 0, Math.PI * 2);
        ctx.fillStyle = preset.sun;
        ctx.fill();
    }

    drawStars(ctx) {
        const time = this.time;
        for (const star of this.stars) {
            // Twinkle: oscillate brightness using sin
            const twinkle = Math.sin(time * star.twinkleSpeed);
            const alpha = star.brightness * (0.6 + 0.4 * twinkle);
            ctx.globalAlpha = Math.max(0.05, alpha);
            ctx.fillStyle = star.color;
            // Camera-based parallax on stars
            const sx = ((star.x - this._currentCameraX * 0.02) % CANVAS_WIDTH + CANVAS_WIDTH) % CANVAS_WIDTH;
            ctx.beginPath();
            ctx.arc(sx, star.y, star.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }

    drawParallaxItems(ctx, items, camera, parallax, poolSpacing, drawFn) {
        const effectiveX = camera.x * parallax;
        const poolWidth = items.length * poolSpacing;

        for (const item of items) {
            let screenX = item.x - effectiveX;
            screenX = ((screenX % poolWidth) + poolWidth) % poolWidth - poolWidth * 0.1;
            if (screenX > -300 && screenX < CANVAS_WIDTH + 300) {
                drawFn(ctx, screenX, item);
            }
        }
    }

    drawClouds(ctx, camera) {
        const cloudColor = this.mapCloudColor || this.timePreset.cloudColor;
        const time = this.time;
        // Store camera.x for star parallax
        this._currentCameraX = camera.x;

        this.drawParallaxItems(ctx, this.clouds, camera, 0.05, 300, (ctx, sx, cloud) => {
            // Drift animation: offset based on time
            const drift = time * cloud.driftSpeed;
            const cx = sx + (drift % 600) - 300;
            const cy = cloud.y;

            ctx.globalAlpha = cloud.opacity;

            // Shadow ellipses (slightly darker, drawn first at bottom)
            ctx.fillStyle = this._darkenColor(cloudColor, 0.1);
            ctx.beginPath();
            ctx.ellipse(cx - cloud.width * 0.15, cy + cloud.height * 0.25, cloud.width * 0.28, cloud.height * 0.35, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(cx + cloud.width * 0.2, cy + cloud.height * 0.22, cloud.width * 0.25, cloud.height * 0.3, 0, 0, Math.PI * 2);
            ctx.fill();

            // Main cloud body: 5-6 overlapping ellipses for fluffy shape
            ctx.fillStyle = cloudColor;
            // Center large ellipse
            ctx.beginPath();
            ctx.ellipse(cx, cy, cloud.width * 0.45, cloud.height * 0.5, 0, 0, Math.PI * 2);
            ctx.fill();
            // Left puff
            ctx.beginPath();
            ctx.ellipse(cx - cloud.width * 0.3, cy + 2, cloud.width * 0.28, cloud.height * 0.4, 0, 0, Math.PI * 2);
            ctx.fill();
            // Right puff
            ctx.beginPath();
            ctx.ellipse(cx + cloud.width * 0.28, cy + 1, cloud.width * 0.32, cloud.height * 0.42, 0, 0, Math.PI * 2);
            ctx.fill();
            // Top puff
            ctx.beginPath();
            ctx.ellipse(cx + cloud.width * 0.05, cy - cloud.height * 0.2, cloud.width * 0.25, cloud.height * 0.35, 0, 0, Math.PI * 2);
            ctx.fill();
            // Top-left puff
            ctx.beginPath();
            ctx.ellipse(cx - cloud.width * 0.15, cy - cloud.height * 0.12, cloud.width * 0.2, cloud.height * 0.3, 0, 0, Math.PI * 2);
            ctx.fill();
            // Far right small puff
            ctx.beginPath();
            ctx.ellipse(cx + cloud.width * 0.42, cy + 4, cloud.width * 0.15, cloud.height * 0.28, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.globalAlpha = 1;
        });
    }

    _darkenColor(color, amount) {
        const key = `darken_${color}_${amount}`;
        if (this._colorCache[key]) return this._colorCache[key];
        const canvas = document.createElement('canvas');
        canvas.width = 1;
        canvas.height = 1;
        const tempCtx = canvas.getContext('2d');
        tempCtx.fillStyle = color;
        tempCtx.fillRect(0, 0, 1, 1);
        const data = tempCtx.getImageData(0, 0, 1, 1).data;
        const factor = 1 - amount;
        const r = Math.floor(data[0] * factor);
        const g = Math.floor(data[1] * factor);
        const b = Math.floor(data[2] * factor);
        const result = `rgb(${r}, ${g}, ${b})`;
        this._colorCache[key] = result;
        return result;
    }

    drawMountains(ctx, camera) {
        const totalMountains = this.mountains.length;
        this.drawParallaxItems(ctx, this.mountains, camera, 0.1, 400, (ctx, sx, mt) => {
            // Atmospheric haze: far mountains (low index) are more transparent
            const hazeAlpha = 0.5 + (mt.index / totalMountains) * 0.5;
            ctx.globalAlpha = hazeAlpha;

            // Build jagged ridgeline path
            const halfW = mt.width / 2;
            const baseY = GROUND_SCREEN_Y;
            const peakY = baseY - mt.height;

            ctx.fillStyle = mt.color;
            ctx.beginPath();
            ctx.moveTo(sx - halfW, baseY);

            // Left slope up to first ridge point
            const ridges = mt.ridgeOffsets;
            // Build sorted ridge points from left to right
            const points = [];
            for (const ridge of ridges) {
                const rx = sx - halfW + ridge.pos * mt.width;
                const ry = baseY - mt.height * ridge.height;
                points.push({ x: rx, y: ry });
            }
            // Add the true peak near center
            points.push({ x: sx, y: peakY });
            // Sort by x position
            points.sort((a, b) => a.x - b.x);

            // Draw left base to first point, then through all ridge points, then to right base
            for (const pt of points) {
                ctx.lineTo(pt.x, pt.y);
            }
            ctx.lineTo(sx + halfW, baseY);
            ctx.closePath();
            ctx.fill();

            // Shadow on left side (20% darker overlay)
            ctx.fillStyle = 'rgba(0, 0, 0, 0.20)';
            ctx.beginPath();
            ctx.moveTo(sx - halfW, baseY);
            // Shadow follows the left half of the ridgeline
            const centerX = sx;
            for (const pt of points) {
                if (pt.x <= centerX) {
                    ctx.lineTo(pt.x, pt.y);
                }
            }
            // Find peak or center point
            const peakPoint = points.reduce((a, b) => a.y < b.y ? a : b);
            ctx.lineTo(peakPoint.x, peakPoint.y);
            // Down the center to base
            ctx.lineTo(sx, baseY);
            ctx.closePath();
            ctx.fill();

            // Light side highlight (right side, subtle bright overlay)
            ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
            ctx.beginPath();
            ctx.moveTo(sx + halfW, baseY);
            for (let pi = points.length - 1; pi >= 0; pi--) {
                if (points[pi].x >= centerX) {
                    ctx.lineTo(points[pi].x, points[pi].y);
                }
            }
            ctx.lineTo(peakPoint.x, peakPoint.y);
            ctx.lineTo(sx, baseY);
            ctx.closePath();
            ctx.fill();

            // Rocky face texture: small lines and dots for craggy look
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
            ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
            ctx.lineWidth = 0.5;
            const rockCount = Math.min(12, Math.floor(mt.width / 20));
            for (let ri = 0; ri < rockCount; ri++) {
                const rSeed = mt.index * 100 + ri;
                const rFrac = this._seededRandom(rSeed);
                const rFrac2 = this._seededRandom(rSeed + 50);
                const rFrac3 = this._seededRandom(rSeed + 100);
                // Position within mountain silhouette
                const rx = sx - halfW * 0.7 + rFrac * mt.width * 0.7;
                // Must be below the ridgeline - approximate
                const heightAtX = mt.height * (1 - Math.abs((rx - sx) / halfW));
                const ry = baseY - heightAtX * (0.2 + rFrac2 * 0.6);
                // Small crag line
                ctx.beginPath();
                ctx.moveTo(rx, ry);
                ctx.lineTo(rx + (rFrac3 - 0.5) * 8, ry + 4 + rFrac3 * 6);
                ctx.stroke();
                // Small dot
                ctx.beginPath();
                ctx.arc(rx + 2, ry + 2, 1 + rFrac3, 0, Math.PI * 2);
                ctx.fill();
            }

            // Snow cap on tall mountains (with dripping edge)
            if (mt.height > 130) {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
                ctx.beginPath();
                ctx.moveTo(peakPoint.x, peakPoint.y);
                const snowLeftX = peakPoint.x - mt.width * 0.08;
                const snowRightX = peakPoint.x + mt.width * 0.08;
                const snowBaseY = peakPoint.y + mt.height * 0.18;
                // Left edge with drip
                ctx.lineTo(snowLeftX, snowBaseY);
                // Dripping edge: jagged bottom
                const dripCount = 5;
                for (let di = 0; di < dripCount; di++) {
                    const dFrac = (di + 1) / (dripCount + 1);
                    const dx = snowLeftX + dFrac * (snowRightX - snowLeftX);
                    const dSeed = mt.index * 200 + di;
                    const dripLen = this._seededRandom(dSeed) * 6 + 2;
                    // Alternating drip points: down, up, down, up...
                    if (di % 2 === 0) {
                        ctx.lineTo(dx, snowBaseY + dripLen);
                    } else {
                        ctx.lineTo(dx, snowBaseY - 1);
                    }
                }
                ctx.lineTo(snowRightX, snowBaseY);
                ctx.closePath();
                ctx.fill();
            }

            ctx.globalAlpha = 1;
        });
    }

    drawBuildings(ctx, camera) {
        this.drawParallaxItems(ctx, this.buildings, camera, 0.3, 200, (ctx, sx, bldg) => {
            const baseY = GROUND_SCREEN_Y;
            const leftX = sx - bldg.width / 2;
            const topY = baseY - bldg.height;
            const sideWidth = bldg.width * 0.2;
            const mainWidth = bldg.width - sideWidth;

            // Main building face
            ctx.fillStyle = bldg.color;
            ctx.fillRect(leftX, topY, mainWidth, bldg.height);

            // Brick/stone texture: horizontal mortar lines with offset
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.06)';
            ctx.lineWidth = 0.5;
            const brickH = 8;
            for (let by = topY + brickH; by < baseY; by += brickH) {
                // Horizontal mortar line
                ctx.beginPath();
                ctx.moveTo(leftX, by);
                ctx.lineTo(leftX + mainWidth, by);
                ctx.stroke();
                // Vertical mortar joints (offset every other row)
                const rowIdx = Math.floor((by - topY) / brickH);
                const brickW = 16;
                const offset = (rowIdx % 2 === 0) ? 0 : brickW / 2;
                ctx.strokeStyle = 'rgba(0, 0, 0, 0.04)';
                for (let bx = leftX + offset; bx < leftX + mainWidth; bx += brickW) {
                    ctx.beginPath();
                    ctx.moveTo(bx, by);
                    ctx.lineTo(bx, by - brickH);
                    ctx.stroke();
                }
                ctx.strokeStyle = 'rgba(0, 0, 0, 0.06)';
            }

            // 3D depth side panel (right 20%, slightly darker)
            ctx.fillStyle = bldg.color;
            ctx.fillRect(leftX + mainWidth, topY, sideWidth, bldg.height);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
            ctx.fillRect(leftX + mainWidth, topY, sideWidth, bldg.height);

            // Roof line
            ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
            ctx.fillRect(leftX - 2, topY - 3, bldg.width + 4, 5);

            // Rooftop details
            if (bldg.rooftopType === 1) {
                // AC unit: small gray box on roof
                ctx.fillStyle = '#888888';
                ctx.fillRect(leftX + mainWidth * 0.3, topY - 10, 14, 10);
                ctx.fillStyle = '#666666';
                ctx.fillRect(leftX + mainWidth * 0.3, topY - 10, 14, 2);
                // Fan grill lines
                ctx.strokeStyle = '#555555';
                ctx.lineWidth = 1;
                for (let i = 0; i < 3; i++) {
                    ctx.beginPath();
                    ctx.moveTo(leftX + mainWidth * 0.3 + 2, topY - 7 + i * 3);
                    ctx.lineTo(leftX + mainWidth * 0.3 + 12, topY - 7 + i * 3);
                    ctx.stroke();
                }
            } else if (bldg.rooftopType === 2) {
                // Water tank: cylinder shape
                ctx.fillStyle = '#777777';
                // Tank legs
                ctx.fillRect(leftX + mainWidth * 0.35, topY - 8, 2, 8);
                ctx.fillRect(leftX + mainWidth * 0.65, topY - 8, 2, 8);
                // Tank body (ellipse)
                ctx.fillStyle = '#999999';
                ctx.beginPath();
                ctx.ellipse(leftX + mainWidth * 0.5, topY - 14, 10, 7, 0, 0, Math.PI * 2);
                ctx.fill();
                // Highlight on tank
                ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
                ctx.beginPath();
                ctx.ellipse(leftX + mainWidth * 0.47, topY - 16, 5, 3, 0, 0, Math.PI * 2);
                ctx.fill();
            }

            // Windows (only lit windows based on windowMask)
            const winSize = 6;
            const winGap = 12;
            const cols = Math.floor(mainWidth / winGap) - 1;
            const rows = Math.floor(bldg.height / winGap) - 1;
            let winIndex = 0;
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    if (winIndex < bldg.windowMask.length && bldg.windowMask[winIndex]) {
                        // Lit window
                        ctx.fillStyle = 'rgba(255, 255, 200, 0.8)';
                        const wx = leftX + winGap + c * winGap;
                        const wy = topY + winGap + r * winGap;
                        ctx.fillRect(wx, wy, winSize, winSize);
                    } else {
                        // Dark window
                        ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
                        const wx = leftX + winGap + c * winGap;
                        const wy = topY + winGap + r * winGap;
                        ctx.fillRect(wx, wy, winSize, winSize);
                    }
                    winIndex++;
                }
            }

            // Weathering marks: dark streaks running down from some windows
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
            ctx.lineWidth = 1.5;
            winIndex = 0;
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    if (winIndex < bldg.windowMask.length && bldg.windowMask[winIndex]) {
                        // ~30% chance of weathering streak below lit windows
                        const streakSeed = bldg.x * 100 + winIndex;
                        if (this._seededRandom(streakSeed) < 0.3) {
                            const wx = leftX + winGap + c * winGap + winSize / 2;
                            const wy = topY + winGap + r * winGap + winSize;
                            const streakLen = 8 + this._seededRandom(streakSeed + 1) * 15;
                            ctx.beginPath();
                            ctx.moveTo(wx, wy);
                            ctx.lineTo(wx + (this._seededRandom(streakSeed + 2) - 0.5) * 2, wy + streakLen);
                            ctx.stroke();
                        }
                    }
                    winIndex++;
                }
            }

            // Door at base of building
            const doorW = Math.min(10, mainWidth * 0.2);
            const doorH = 14;
            const doorX = leftX + mainWidth * 0.5 - doorW / 2;
            const doorY = baseY - doorH;
            ctx.fillStyle = 'rgba(60, 40, 25, 0.8)';
            ctx.fillRect(doorX, doorY, doorW, doorH);
            // Door frame
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
            ctx.lineWidth = 0.8;
            ctx.strokeRect(doorX, doorY, doorW, doorH);
            // Door knob
            ctx.fillStyle = 'rgba(180, 160, 80, 0.7)';
            ctx.beginPath();
            ctx.arc(doorX + doorW * 0.8, doorY + doorH * 0.55, 1, 0, Math.PI * 2);
            ctx.fill();

            // Fire escape on some buildings (seeded based on building x)
            const fireEscapeSeed = bldg.x * 7.3;
            if (this._seededRandom(fireEscapeSeed) < 0.35 && bldg.height > 80) {
                ctx.strokeStyle = 'rgba(80, 80, 80, 0.5)';
                ctx.lineWidth = 1;
                const feX = leftX + mainWidth * 0.85;
                const feW = 8;
                const feStepH = 18;
                const feStartY = topY + 15;
                for (let fy = feStartY; fy < baseY - feStepH; fy += feStepH) {
                    // Platform
                    ctx.beginPath();
                    ctx.moveTo(feX, fy);
                    ctx.lineTo(feX + feW, fy);
                    ctx.stroke();
                    // Zigzag stairs to next platform
                    ctx.beginPath();
                    ctx.moveTo(feX, fy);
                    ctx.lineTo(feX + feW, fy + feStepH * 0.5);
                    ctx.lineTo(feX, fy + feStepH);
                    ctx.stroke();
                    // Railing verticals
                    ctx.beginPath();
                    ctx.moveTo(feX, fy);
                    ctx.lineTo(feX, fy - 4);
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.moveTo(feX + feW, fy);
                    ctx.lineTo(feX + feW, fy - 4);
                    ctx.stroke();
                }
            }
        });
    }

    drawTrees(ctx, camera) {
        this.drawParallaxItems(ctx, this.trees, camera, 0.6, 120, (ctx, sx, tree) => {
            const baseY = GROUND_SCREEN_Y;
            const cr = tree.canopyRadius;
            const canopyCenterY = baseY - tree.trunkHeight - cr * 0.6;

            // Trunk
            ctx.fillStyle = '#8B5E3C';
            ctx.fillRect(
                sx - tree.trunkWidth / 2,
                baseY - tree.trunkHeight,
                tree.trunkWidth,
                tree.trunkHeight
            );
            // Trunk highlight
            ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
            ctx.fillRect(
                sx - tree.trunkWidth / 2,
                baseY - tree.trunkHeight,
                tree.trunkWidth * 0.3,
                tree.trunkHeight
            );

            // Bark texture: vertical lines with slight color variation
            ctx.strokeStyle = 'rgba(60, 35, 15, 0.25)';
            ctx.lineWidth = 0.5;
            const trunkLeft = sx - tree.trunkWidth / 2;
            const trunkTop = baseY - tree.trunkHeight;
            for (let bi = 1; bi < Math.floor(tree.trunkWidth / 2); bi++) {
                const barkSeed = tree.x * 50 + bi;
                const bx = trunkLeft + bi * 2 + (this._seededRandom(barkSeed) - 0.5) * 1;
                ctx.beginPath();
                ctx.moveTo(bx, trunkTop + this._seededRandom(barkSeed + 10) * 4);
                ctx.lineTo(bx + (this._seededRandom(barkSeed + 20) - 0.5) * 1.5, baseY);
                ctx.stroke();
            }

            // Trunk knots: small dark circles
            const knotCount = tree.trunkWidth > 8 ? 2 : 1;
            for (let ki = 0; ki < knotCount; ki++) {
                const kSeed = tree.x * 30 + ki;
                const kx = trunkLeft + tree.trunkWidth * (0.25 + this._seededRandom(kSeed) * 0.5);
                const ky = trunkTop + tree.trunkHeight * (0.3 + this._seededRandom(kSeed + 5) * 0.4);
                ctx.fillStyle = 'rgba(50, 30, 10, 0.4)';
                ctx.beginPath();
                ctx.ellipse(kx, ky, 1.5, 2, 0, 0, Math.PI * 2);
                ctx.fill();
                // Knot ring
                ctx.strokeStyle = 'rgba(50, 30, 10, 0.2)';
                ctx.lineWidth = 0.5;
                ctx.beginPath();
                ctx.ellipse(kx, ky, 2.5, 3, 0, 0, Math.PI * 2);
                ctx.stroke();
            }

            if (tree.shape === 0) {
                // Round canopy: 3 overlapping circles
                // Shadow circle at bottom
                ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
                ctx.beginPath();
                ctx.arc(sx, canopyCenterY + cr * 0.3, cr * 0.7, 0, Math.PI * 2);
                ctx.fill();
                // Main canopy
                ctx.fillStyle = tree.color;
                ctx.beginPath();
                ctx.arc(sx, canopyCenterY, cr, 0, Math.PI * 2);
                ctx.fill();
                // Left puff
                ctx.beginPath();
                ctx.arc(sx - cr * 0.5, canopyCenterY + cr * 0.1, cr * 0.65, 0, Math.PI * 2);
                ctx.fill();
                // Right puff
                ctx.beginPath();
                ctx.arc(sx + cr * 0.45, canopyCenterY + cr * 0.15, cr * 0.6, 0, Math.PI * 2);
                ctx.fill();
                // Highlight
                ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
                ctx.beginPath();
                ctx.arc(sx - cr * 0.2, canopyCenterY - cr * 0.3, cr * 0.45, 0, Math.PI * 2);
                ctx.fill();
            } else if (tree.shape === 1) {
                // Tall oval canopy
                const tallCenterY = canopyCenterY - cr * 0.2;
                // Shadow at bottom
                ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
                ctx.beginPath();
                ctx.ellipse(sx, tallCenterY + cr * 0.5, cr * 0.5, cr * 0.4, 0, 0, Math.PI * 2);
                ctx.fill();
                // Main tall ellipse
                ctx.fillStyle = tree.color;
                ctx.beginPath();
                ctx.ellipse(sx, tallCenterY, cr * 0.65, cr * 1.2, 0, 0, Math.PI * 2);
                ctx.fill();
                // Upper puff
                ctx.beginPath();
                ctx.ellipse(sx, tallCenterY - cr * 0.5, cr * 0.5, cr * 0.6, 0, 0, Math.PI * 2);
                ctx.fill();
                // Side puff
                ctx.beginPath();
                ctx.ellipse(sx + cr * 0.25, tallCenterY + cr * 0.1, cr * 0.4, cr * 0.7, 0, 0, Math.PI * 2);
                ctx.fill();
                // Highlight
                ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
                ctx.beginPath();
                ctx.ellipse(sx - cr * 0.15, tallCenterY - cr * 0.5, cr * 0.3, cr * 0.4, 0, 0, Math.PI * 2);
                ctx.fill();
            } else {
                // Wide spread canopy (shape === 2)
                const wideCenterY = canopyCenterY + cr * 0.1;
                // Shadow at bottom
                ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
                ctx.beginPath();
                ctx.ellipse(sx, wideCenterY + cr * 0.25, cr * 1.0, cr * 0.3, 0, 0, Math.PI * 2);
                ctx.fill();
                // Main wide ellipse
                ctx.fillStyle = tree.color;
                ctx.beginPath();
                ctx.ellipse(sx, wideCenterY, cr * 1.2, cr * 0.65, 0, 0, Math.PI * 2);
                ctx.fill();
                // Left spread
                ctx.beginPath();
                ctx.ellipse(sx - cr * 0.7, wideCenterY + cr * 0.05, cr * 0.55, cr * 0.5, 0, 0, Math.PI * 2);
                ctx.fill();
                // Right spread
                ctx.beginPath();
                ctx.ellipse(sx + cr * 0.65, wideCenterY + cr * 0.08, cr * 0.5, cr * 0.45, 0, 0, Math.PI * 2);
                ctx.fill();
                // Highlight
                ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
                ctx.beginPath();
                ctx.ellipse(sx - cr * 0.2, wideCenterY - cr * 0.2, cr * 0.5, cr * 0.3, 0, 0, Math.PI * 2);
                ctx.fill();
            }

            // Leaf clusters: overlapping small circles of varied greens on canopy
            const clusterCount = Math.min(6, Math.floor(cr / 4));
            const effCanopyY = tree.shape === 1 ? canopyCenterY - cr * 0.2 : tree.shape === 2 ? canopyCenterY + cr * 0.1 : canopyCenterY;
            for (let li = 0; li < clusterCount; li++) {
                const lSeed = tree.x * 70 + li;
                const lAngle = this._seededRandom(lSeed) * Math.PI * 2;
                const lDist = this._seededRandom(lSeed + 1) * cr * 0.6;
                const lcx = sx + Math.cos(lAngle) * lDist;
                const lcy = effCanopyY + Math.sin(lAngle) * lDist * 0.6;
                const lcr = cr * (0.15 + this._seededRandom(lSeed + 2) * 0.15);
                // Slightly varied green
                const greenShift = Math.floor((this._seededRandom(lSeed + 3) - 0.5) * 30);
                const rComp = Math.max(0, Math.min(255, 30 + greenShift));
                const gComp = Math.max(0, Math.min(255, 100 + greenShift));
                const bComp = Math.max(0, Math.min(255, 20 + greenShift));
                ctx.fillStyle = `rgba(${rComp}, ${gComp}, ${bComp}, 0.25)`;
                ctx.beginPath();
                ctx.arc(lcx, lcy, lcr, 0, Math.PI * 2);
                ctx.fill();
            }
        });
    }

    drawRoad(ctx, camera, margin) {
        const m = margin || 0;
        const left = -m;
        const right = CANVAS_WIDTH + m;
        const width = right - left;

        // Road surface
        ctx.fillStyle = this.roadColor || this.timePreset.roadColor;
        ctx.fillRect(left, GROUND_SCREEN_Y, width, ROAD_HEIGHT + m);

        // Subtle road texture gradient (darker at edges)
        const roadGrad = ctx.createLinearGradient(0, GROUND_SCREEN_Y, 0, GROUND_SCREEN_Y + ROAD_HEIGHT);
        roadGrad.addColorStop(0, 'rgba(0, 0, 0, 0.15)');
        roadGrad.addColorStop(0.15, 'rgba(0, 0, 0, 0)');
        roadGrad.addColorStop(0.85, 'rgba(0, 0, 0, 0)');
        roadGrad.addColorStop(1, 'rgba(0, 0, 0, 0.2)');
        ctx.fillStyle = roadGrad;
        ctx.fillRect(left, GROUND_SCREEN_Y, width, ROAD_HEIGHT + m);

        // Faint horizontal asphalt texture lines
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.04)';
        ctx.lineWidth = 1;
        const textureSpacing = 6;
        const textureOffset = (camera.x * 0.3) % textureSpacing;
        for (let y = GROUND_SCREEN_Y + 3; y < GROUND_SCREEN_Y + ROAD_HEIGHT - 3; y += textureSpacing) {
            ctx.beginPath();
            ctx.moveTo(left, y + textureOffset * 0.2);
            ctx.lineTo(right, y - textureOffset * 0.2);
            ctx.stroke();
        }

        // Asphalt speckle texture: seeded random dark/light dots across road surface
        // Use camera-based tile seed so speckles stay stable as camera scrolls
        const tileSize = 80; // virtual tile width in world coords
        const camTileStart = Math.floor((camera.x - CANVAS_WIDTH) / tileSize);
        const camTileEnd = Math.ceil((camera.x + CANVAS_WIDTH * 2) / tileSize);
        const specklesPerTile = 8;
        for (let tile = camTileStart; tile <= camTileEnd; tile++) {
            for (let si = 0; si < specklesPerTile; si++) {
                const seed = tile * 100 + si;
                const worldX = tile * tileSize + this._seededRandom(seed) * tileSize;
                const screenSpeckleX = worldX - camera.x + CANVAS_WIDTH / 2;
                if (screenSpeckleX < left - 5 || screenSpeckleX > right + 5) continue;
                const speckleY = GROUND_SCREEN_Y + 4 + this._seededRandom(seed + 1) * (ROAD_HEIGHT - 8);
                const isDark = this._seededRandom(seed + 2) > 0.5;
                ctx.fillStyle = isDark ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.04)';
                ctx.fillRect(screenSpeckleX, speckleY, 1.5, 1.5);
            }
        }

        // Road cracks: thin dark lines at random intervals (seeded)
        const crackTileStart = Math.floor((camera.x - CANVAS_WIDTH) / 200);
        const crackTileEnd = Math.ceil((camera.x + CANVAS_WIDTH * 2) / 200);
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
        ctx.lineWidth = 0.5;
        for (let ct = crackTileStart; ct <= crackTileEnd; ct++) {
            const cSeed = ct * 37;
            if (this._seededRandom(cSeed) > 0.4) continue; // ~40% of tiles have a crack
            const crackWorldX = ct * 200 + this._seededRandom(cSeed + 1) * 200;
            const crackScreenX = crackWorldX - camera.x + CANVAS_WIDTH / 2;
            if (crackScreenX < left - 20 || crackScreenX > right + 20) continue;
            const crackStartY = GROUND_SCREEN_Y + 3 + this._seededRandom(cSeed + 2) * (ROAD_HEIGHT * 0.3);
            const crackLen = 10 + this._seededRandom(cSeed + 3) * 20;
            ctx.beginPath();
            ctx.moveTo(crackScreenX, crackStartY);
            ctx.lineTo(crackScreenX + (this._seededRandom(cSeed + 4) - 0.5) * 6, crackStartY + crackLen * 0.5);
            ctx.lineTo(crackScreenX + (this._seededRandom(cSeed + 5) - 0.5) * 8, crackStartY + crackLen);
            ctx.stroke();
        }

        // Oil stains: small semi-transparent dark ellipses
        const oilTileStart = Math.floor((camera.x - CANVAS_WIDTH) / 300);
        const oilTileEnd = Math.ceil((camera.x + CANVAS_WIDTH * 2) / 300);
        for (let ot = oilTileStart; ot <= oilTileEnd; ot++) {
            const oSeed = ot * 53;
            if (this._seededRandom(oSeed) > 0.35) continue; // ~35% of tiles have an oil stain
            const oilWorldX = ot * 300 + this._seededRandom(oSeed + 1) * 300;
            const oilScreenX = oilWorldX - camera.x + CANVAS_WIDTH / 2;
            if (oilScreenX < left - 15 || oilScreenX > right + 15) continue;
            const oilY = GROUND_SCREEN_Y + ROAD_HEIGHT * (0.3 + this._seededRandom(oSeed + 2) * 0.4);
            const oilRx = 4 + this._seededRandom(oSeed + 3) * 6;
            const oilRy = 2 + this._seededRandom(oSeed + 4) * 3;
            ctx.fillStyle = 'rgba(20, 15, 10, 0.08)';
            ctx.beginPath();
            ctx.ellipse(oilScreenX, oilY, oilRx, oilRy, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        // Road edge gravel/dirt strips (top and bottom edges)
        const gravelStripH = 4;
        // Top edge gravel
        ctx.fillStyle = 'rgba(140, 120, 90, 0.15)';
        ctx.fillRect(left, GROUND_SCREEN_Y - 2, width, gravelStripH);
        // Bottom edge gravel
        ctx.fillStyle = 'rgba(140, 120, 90, 0.12)';
        ctx.fillRect(left, GROUND_SCREEN_Y + ROAD_HEIGHT - 2, width, gravelStripH);
        // Small gravel speckles along edges
        const gravelTileStart = Math.floor((camera.x - CANVAS_WIDTH) / 60);
        const gravelTileEnd = Math.ceil((camera.x + CANVAS_WIDTH * 2) / 60);
        for (let gt = gravelTileStart; gt <= gravelTileEnd; gt++) {
            for (let gi = 0; gi < 3; gi++) {
                const gSeed = gt * 20 + gi;
                const gWorldX = gt * 60 + this._seededRandom(gSeed) * 60;
                const gScreenX = gWorldX - camera.x + CANVAS_WIDTH / 2;
                if (gScreenX < left - 3 || gScreenX > right + 3) continue;
                // Top edge speckle
                const gyTop = GROUND_SCREEN_Y - 1 + this._seededRandom(gSeed + 1) * 3;
                ctx.fillStyle = 'rgba(110, 95, 70, 0.2)';
                ctx.fillRect(gScreenX, gyTop, 1.5, 1);
                // Bottom edge speckle
                const gyBot = GROUND_SCREEN_Y + ROAD_HEIGHT - 1 + this._seededRandom(gSeed + 2) * 3;
                ctx.fillRect(gScreenX, gyBot, 1.5, 1);
            }
        }

        // Road edge line (top - white)
        ctx.strokeStyle = '#CCCCCC';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(left, GROUND_SCREEN_Y);
        ctx.lineTo(right, GROUND_SCREEN_Y);
        ctx.stroke();

        // Curb / shoulder stripe (yellow)
        ctx.strokeStyle = '#CCAA44';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(left, GROUND_SCREEN_Y + 5);
        ctx.lineTo(right, GROUND_SCREEN_Y + 5);
        ctx.stroke();

        // Dashed lane markings at 1/4 road height
        ctx.strokeStyle = COLORS.roadLine;
        ctx.lineWidth = 2;
        ctx.setLineDash([20, 30]);
        ctx.lineDashOffset = -(camera.x % 50);
        ctx.beginPath();
        ctx.moveTo(left, GROUND_SCREEN_Y + ROAD_HEIGHT * 0.25);
        ctx.lineTo(right, GROUND_SCREEN_Y + ROAD_HEIGHT * 0.25);
        ctx.stroke();

        // Dashed center line (at 1/2 road height)
        ctx.strokeStyle = COLORS.roadLine;
        ctx.lineWidth = 3;
        ctx.setLineDash([30, 20]);
        ctx.lineDashOffset = -(camera.x % 50);
        ctx.beginPath();
        ctx.moveTo(left, GROUND_SCREEN_Y + ROAD_HEIGHT / 2);
        ctx.lineTo(right, GROUND_SCREEN_Y + ROAD_HEIGHT / 2);
        ctx.stroke();

        // Worn/faded sections on center line: overlay road-color rectangles to partially erase dashes
        ctx.setLineDash([]);
        const wornTileStart = Math.floor((camera.x - CANVAS_WIDTH) / 150);
        const wornTileEnd = Math.ceil((camera.x + CANVAS_WIDTH * 2) / 150);
        for (let wt = wornTileStart; wt <= wornTileEnd; wt++) {
            const wSeed = wt * 71;
            if (this._seededRandom(wSeed) > 0.3) continue; // ~30% of sections are worn
            const wornWorldX = wt * 150 + this._seededRandom(wSeed + 1) * 100;
            const wornScreenX = wornWorldX - camera.x + CANVAS_WIDTH / 2;
            if (wornScreenX < left - 30 || wornScreenX > right + 30) continue;
            const wornW = 15 + this._seededRandom(wSeed + 2) * 20;
            const fadeAlpha = 0.3 + this._seededRandom(wSeed + 3) * 0.4;
            ctx.fillStyle = `rgba(80, 80, 80, ${fadeAlpha})`;
            ctx.fillRect(wornScreenX, GROUND_SCREEN_Y + ROAD_HEIGHT / 2 - 2, wornW, 4);
        }

        // Dashed lane markings at 3/4 road height
        ctx.strokeStyle = COLORS.roadLine;
        ctx.lineWidth = 2;
        ctx.setLineDash([20, 30]);
        ctx.lineDashOffset = -(camera.x % 50);
        ctx.beginPath();
        ctx.moveTo(left, GROUND_SCREEN_Y + ROAD_HEIGHT * 0.75);
        ctx.lineTo(right, GROUND_SCREEN_Y + ROAD_HEIGHT * 0.75);
        ctx.stroke();

        ctx.setLineDash([]);

        // Bottom road edge
        ctx.strokeStyle = '#444444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(left, GROUND_SCREEN_Y + ROAD_HEIGHT);
        ctx.lineTo(right, GROUND_SCREEN_Y + ROAD_HEIGHT);
        ctx.stroke();

        // Road surface sheen — subtle glossy reflection near top of road
        const sheenGrad = ctx.createLinearGradient(0, GROUND_SCREEN_Y, 0, GROUND_SCREEN_Y + 25);
        sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0.04)');
        sheenGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.02)');
        sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = sheenGrad;
        ctx.fillRect(left, GROUND_SCREEN_Y, width, 25);

        // Road shoulder / dirt beyond bottom edge
        const shoulderGrad = ctx.createLinearGradient(0, GROUND_SCREEN_Y + ROAD_HEIGHT, 0, GROUND_SCREEN_Y + ROAD_HEIGHT + 15);
        shoulderGrad.addColorStop(0, 'rgba(100, 85, 60, 0.3)');
        shoulderGrad.addColorStop(1, 'rgba(80, 70, 50, 0.1)');
        ctx.fillStyle = shoulderGrad;
        ctx.fillRect(left, GROUND_SCREEN_Y + ROAD_HEIGHT, width, 15);
    }

    _drawHail(ctx, time) {
        ctx.save();
        // Hailstones — small white/ice blue circles falling fast
        for (let i = 0; i < 120; i++) {
            const seed = i * 73.37;
            const x = ((seed * 7.13 + time * 600) % (CANVAS_WIDTH + 100)) - 50;
            const y = ((seed * 3.91 + time * 900) % (CANVAS_HEIGHT + 100)) - 50;
            const size = 2 + (i % 3);
            ctx.fillStyle = i % 3 === 0 ? '#FFFFFF' : 'rgba(200, 220, 255, 0.9)';
            ctx.beginPath();
            ctx.arc(x, y, size, 0, Math.PI * 2);
            ctx.fill();
        }
        // Impact splashes on ground
        for (let i = 0; i < 15; i++) {
            const seed = i * 127.3;
            const x = ((seed * 11.7 + time * 400) % CANVAS_WIDTH);
            const splashPhase = ((seed + time * 8) % 1);
            if (splashPhase < 0.3) {
                const splashR = splashPhase * 20;
                ctx.strokeStyle = `rgba(200, 220, 255, ${0.5 - splashPhase})`;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.arc(x, CANVAS_HEIGHT * 0.82, splashR, 0, Math.PI * 2);
                ctx.stroke();
            }
        }
        ctx.restore();
    }

    _drawBlizzard(ctx, time) {
        ctx.save();
        // Dense horizontal snow + whiteout
        // Extra snow particles moving sideways
        for (let i = 0; i < 200; i++) {
            const seed = i * 97.13;
            const x = ((seed * 5.7 - time * 350 + Math.sin(seed + time * 2) * 40) % (CANVAS_WIDTH + 200)) - 100;
            const y = ((seed * 3.3 + time * 200) % (CANVAS_HEIGHT + 100)) - 50;
            const size = 1.5 + (i % 4) * 0.8;
            ctx.fillStyle = `rgba(255, 255, 255, ${0.4 + (i % 3) * 0.2})`;
            ctx.beginPath();
            ctx.arc(x, y, size, 0, Math.PI * 2);
            ctx.fill();
        }
        // Whiteout overlay
        const whiteout = 0.12 + Math.sin(time * 0.5) * 0.04;
        ctx.fillStyle = `rgba(220, 230, 245, ${whiteout})`;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        ctx.restore();
    }

    _drawHeatwave(ctx, time) {
        ctx.save();
        // Heat shimmer effect — wavy distortion overlay
        const shimmerAlpha = 0.04 + Math.sin(time * 2) * 0.02;
        // Warm yellow/orange tint overlay
        ctx.fillStyle = `rgba(255, 200, 100, ${shimmerAlpha})`;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        // Shimmer lines near the ground (heat mirage)
        for (let i = 0; i < 8; i++) {
            const baseY = CANVAS_HEIGHT * 0.7 + i * 8;
            ctx.strokeStyle = `rgba(255, 220, 150, ${0.08 + Math.sin(time * 3 + i) * 0.04})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let x = 0; x < CANVAS_WIDTH; x += 4) {
                const waveY = baseY + Math.sin(x * 0.02 + time * 4 + i * 0.7) * 3;
                if (x === 0) ctx.moveTo(x, waveY);
                else ctx.lineTo(x, waveY);
            }
            ctx.stroke();
        }
        // Floating heat particles
        for (let i = 0; i < 30; i++) {
            const seed = i * 51.7;
            const x = (seed * 7.3 + time * 20) % CANVAS_WIDTH;
            const y = CANVAS_HEIGHT * 0.6 - Math.sin(seed + time * 0.8) * 40 - (i % 10) * 15;
            ctx.fillStyle = `rgba(255, 180, 80, ${0.15 + Math.sin(seed + time) * 0.1})`;
            ctx.beginPath();
            ctx.arc(x, y, 1.5, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    // Seeded pseudo-random for deterministic texture placement (avoids shimmer)
    _seededRandom(seed) {
        const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
        return x - Math.floor(x);
    }

    _drawAsh(ctx, time) {
        ctx.save();
        // Volcanic ash / wildfire ash — dark particles drifting down slowly
        for (let i = 0; i < 150; i++) {
            const seed = i * 61.37;
            const x = ((seed * 9.1 + time * 30 + Math.sin(seed * 0.3 + time) * 50) % (CANVAS_WIDTH + 100)) - 50;
            const y = ((seed * 4.7 + time * 60) % (CANVAS_HEIGHT + 80)) - 40;
            const size = 1 + (i % 4) * 0.5;
            const gray = 40 + (i % 5) * 15;
            ctx.fillStyle = `rgba(${gray}, ${gray}, ${gray + 5}, ${0.5 + (i % 3) * 0.15})`;
            ctx.beginPath();
            ctx.arc(x, y, size, 0, Math.PI * 2);
            ctx.fill();
        }
        // Dark smoky overlay
        ctx.fillStyle = 'rgba(40, 35, 30, 0.08)';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        // Orange-ish glow near horizon
        const grad = ctx.createLinearGradient(0, CANVAS_HEIGHT * 0.5, 0, CANVAS_HEIGHT * 0.85);
        grad.addColorStop(0, 'rgba(180, 80, 20, 0.0)');
        grad.addColorStop(1, 'rgba(180, 80, 20, 0.06)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, CANVAS_HEIGHT * 0.5, CANVAS_WIDTH, CANVAS_HEIGHT * 0.35);
        ctx.restore();
    }
}
