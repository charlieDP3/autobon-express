class ObstacleSystem {
    constructor(mapMode) {
        this.mapMode = mapMode || 'street';
        this.obstacles = [];
        this.nextSpawnX = 600;
        this.cleared = new Set();
        this.idCounter = 0;
    }

    reset(bikeX) {
        this.obstacles = [];
        this.nextSpawnX = bikeX + 600;
        this.cleared = new Set();
    }

    update(bike, camera, dt) {
        // Free ride & combat modes: no obstacles
        if (this.mapMode === 'freeride' || this.mapMode === 'zombie' || this.mapMode === 'cyborg') return null;

        // Per-map gap settings
        const gapSettings = {
            ramppark:  { min: 525, max: 1050 },
            highway:   { min: 630, max: 1150 },
            megaramps: { min: 1050, max: 1890 },
            skatepark: { min: 630, max: 1260 },
            desert:    { min: 735, max: 1470 },
            mountain:  { min: 630, max: 1260 },
            offroad:   { min: 525, max: 1150 },
            city:      { min: 525, max: 1050 },
            forest:    { min: 630, max: 1150 },
            beach:     { min: 735, max: 1365 },
            arctic:    { min: 630, max: 1260 },
            snow:      { min: 700, max: 1400 },
            junkyard:  { min: 420, max: 945 },
            volcano:   { min: 735, max: 1470 },
            rooftop:   { min: 525, max: 1050 },
            swamp:     { min: 735, max: 1365 },
            space:     { min: 840, max: 1470 },
            neon:      { min: 630, max: 1260 },
            loopdeloop: { min: 600, max: 1200 },
        };
        const gaps = gapSettings[this.mapMode] || { min: OBSTACLE_MIN_GAP, max: OBSTACLE_MAX_GAP };

        // Spawn obstacles ahead of the bike
        const minGap = gaps.min;
        const maxGap = gaps.max;
        while (this.nextSpawnX < bike.x + OBSTACLE_SPAWN_DISTANCE) {
            this.spawnObstacle(this.nextSpawnX);
            this.nextSpawnX += minGap + Math.random() * (maxGap - minGap);
        }

        // Remove obstacles far behind the bike
        this.obstacles = this.obstacles.filter(o => o.x > bike.x - 500);

        // Check collisions
        return this.checkCollisions(bike);
    }

    spawnObstacle(x) {
        let type, width, height;

        if (this.mapMode === 'ramppark') {
            // Ramp park: only ramps, varied sizes
            type = 'ramp';
            const roll = Math.random();
            if (roll < 0.4) {
                width = 50 + Math.random() * 20;
                height = 20 + Math.random() * 10;
            } else if (roll < 0.75) {
                width = 70 + Math.random() * 30;
                height = 30 + Math.random() * 15;
            } else {
                width = 90 + Math.random() * 30;
                height = 40 + Math.random() * 15;
            }
        } else if (this.mapMode === 'highway') {
            // Highway: dense traffic, cars and buses only
            const roll = Math.random();
            if (roll < 0.6) {
                type = 'car';
                width = 70 + Math.random() * 20;
                height = 40 + Math.random() * 10;
            } else {
                type = 'bus';
                width = 120 + Math.random() * 30;
                height = 50 + Math.random() * 10;
            }
        } else if (this.mapMode === 'skatepark') {
            // Skate park: halfpipes, kickers, rails, stairsets
            const roll = Math.random();
            if (roll < 0.35) {
                type = 'halfpipe';
                width = 120 + Math.random() * 40;
                height = 50 + Math.random() * 20;
            } else if (roll < 0.65) {
                type = 'kicker';
                width = 40 + Math.random() * 20;
                height = 20 + Math.random() * 15;
            } else if (roll < 0.85) {
                type = 'rail';
                width = 100 + Math.random() * 40;
                height = 30;
            } else {
                type = 'stairset';
                width = 80 + Math.random() * 20;
                height = 35 + Math.random() * 10;
            }
        } else if (this.mapMode === 'megaramps') {
            // Mega ramps: huge ramps only for massive air
            type = 'ramp';
            const roll = Math.random();
            if (roll < 0.3) {
                width = 100 + Math.random() * 20;
                height = 50 + Math.random() * 10;
            } else if (roll < 0.7) {
                width = 110 + Math.random() * 20;
                height = 55 + Math.random() * 15;
            } else {
                width = 120 + Math.random() * 20;
                height = 60 + Math.random() * 10;
            }
        } else if (this.mapMode === 'desert') {
            const roll = Math.random();
            if (roll < 0.50) {
                type = 'sandDune'; width = 80 + Math.random() * 40; height = 25 + Math.random() * 20;
            } else if (roll < 0.80) {
                type = 'tumbleweed'; width = 20 + Math.random() * 10; height = 20 + Math.random() * 10;
            } else {
                type = 'cactus'; width = 15 + Math.random() * 10; height = 40 + Math.random() * 20;
            }
        } else if (this.mapMode === 'mountain') {
            const roll = Math.random();
            if (roll < 0.60) {
                type = 'mountainRamp'; width = 60 + Math.random() * 40; height = 35 + Math.random() * 25;
            } else {
                type = 'rock'; width = 30 + Math.random() * 20; height = 25 + Math.random() * 15;
            }
        } else if (this.mapMode === 'offroad') {
            const roll = Math.random();
            if (roll < 0.55) {
                type = 'dirtHill'; width = 100 + Math.random() * 60; height = 30 + Math.random() * 30;
            } else {
                type = 'dirtRamp'; width = 50 + Math.random() * 30; height = 25 + Math.random() * 20;
            }
        } else if (this.mapMode === 'city') {
            const roll = Math.random();
            if (roll < 0.3) { type = 'car'; width = 70 + Math.random() * 20; height = 40 + Math.random() * 10; }
            else if (roll < 0.55) { type = 'bus'; width = 120 + Math.random() * 30; height = 50 + Math.random() * 10; }
            else if (roll < 0.75) { type = 'cone'; width = 16; height = 24; }
            else if (roll < 0.9) { type = 'hydrant'; width = 16; height = 28; }
            else { type = 'dumpster'; width = 50 + Math.random() * 20; height = 35 + Math.random() * 10; }
        } else if (this.mapMode === 'forest') {
            const roll = Math.random();
            if (roll < 0.40) { type = 'log'; width = 60 + Math.random() * 40; height = 18 + Math.random() * 8; }
            else if (roll < 0.70) { type = 'stump'; width = 25 + Math.random() * 10; height = 20 + Math.random() * 15; }
            else { type = 'ramp'; width = 60 + Math.random() * 30; height = 25 + Math.random() * 15; }
        } else if (this.mapMode === 'beach') {
            const roll = Math.random();
            if (roll < 0.50) { type = 'sandDune'; width = 80 + Math.random() * 40; height = 20 + Math.random() * 15; }
            else if (roll < 0.80) { type = 'umbrella'; width = 20; height = 45 + Math.random() * 10; }
            else { type = 'sandcastle'; width = 30 + Math.random() * 15; height = 25 + Math.random() * 10; }
        } else if (this.mapMode === 'arctic') {
            const roll = Math.random();
            if (roll < 0.45) { type = 'iceRamp'; width = 70 + Math.random() * 30; height = 30 + Math.random() * 20; }
            else if (roll < 0.75) { type = 'iceberg'; width = 30 + Math.random() * 20; height = 35 + Math.random() * 20; }
            else { type = 'snowpile'; width = 40 + Math.random() * 20; height = 20 + Math.random() * 10; }
        } else if (this.mapMode === 'junkyard') {
            const roll = Math.random();
            if (roll < 0.30) { type = 'car'; width = 70 + Math.random() * 20; height = 40 + Math.random() * 10; }
            else if (roll < 0.55) { type = 'barrel'; width = 28; height = 32; }
            else if (roll < 0.75) { type = 'tireStack'; width = 25; height = 35 + Math.random() * 15; }
            else if (roll < 0.9) { type = 'ramp'; width = 50 + Math.random() * 30; height = 20 + Math.random() * 15; }
            else { type = 'dumpster'; width = 50 + Math.random() * 20; height = 35 + Math.random() * 10; }
        } else if (this.mapMode === 'volcano') {
            const roll = Math.random();
            if (roll < 0.45) { type = 'lavaRock'; width = 35 + Math.random() * 20; height = 30 + Math.random() * 15; }
            else if (roll < 0.75) { type = 'mountainRamp'; width = 60 + Math.random() * 40; height = 30 + Math.random() * 20; }
            else { type = 'rock'; width = 30 + Math.random() * 20; height = 25 + Math.random() * 15; }
        } else if (this.mapMode === 'rooftop') {
            const roll = Math.random();
            if (roll < 0.30) { type = 'ramp'; width = 50 + Math.random() * 20; height = 20 + Math.random() * 15; }
            else if (roll < 0.55) { type = 'acUnit'; width = 35 + Math.random() * 15; height = 30 + Math.random() * 10; }
            else if (roll < 0.75) { type = 'vent'; width = 20; height = 35 + Math.random() * 10; }
            else if (roll < 0.9) { type = 'skylight'; width = 40 + Math.random() * 20; height = 10; }
            else { type = 'barrel'; width = 28; height = 32; }
        } else if (this.mapMode === 'swamp') {
            const roll = Math.random();
            if (roll < 0.40) { type = 'mudLog'; width = 80; height = 25; }
            else if (roll < 0.70) { type = 'lilyPad'; width = 60; height = 15; }
            else { type = 'swampStump'; width = 30; height = 40; }
        } else if (this.mapMode === 'space') {
            const roll = Math.random();
            if (roll < 0.40) { type = 'asteroid'; width = 40; height = 40; }
            else if (roll < 0.70) { type = 'crater'; width = 90; height = 20; }
            else { type = 'spaceDebris'; width = 35; height = 30; }
        } else if (this.mapMode === 'snow') {
            const roll = Math.random();
            if (roll < 0.50) { type = 'snowDrift'; width = 60 + Math.random() * 20; height = 25 + Math.random() * 10; }
            else if (roll < 0.80) { type = 'icePatch'; width = 80 + Math.random() * 20; height = 5 + Math.random() * 3; }
            else { type = 'frozenLog'; width = 70 + Math.random() * 20; height = 30 + Math.random() * 10; }
            // Occasional ice ramp instead
            if (Math.random() < 0.15) { type = 'iceRamp'; width = 70 + Math.random() * 30; height = 30 + Math.random() * 20; }
        } else if (this.mapMode === 'neon') {
            const roll = Math.random();
            if (roll < 0.40) { type = 'neonRamp'; width = 70; height = 30; }
            else if (roll < 0.70) { type = 'hologram'; width = 30; height = 50; }
            else { type = 'laserFence'; width = 50; height = 45; }
        } else if (this.mapMode === 'loopdeloop') {
            const roll = Math.random();
            if (roll < 0.50) {
                type = 'loop';
                const diameter = 120 + Math.random() * 60;
                width = diameter;
                height = diameter;
            } else if (roll < 0.80) {
                type = 'ramp';
                width = 60 + Math.random() * 30;
                height = 25 + Math.random() * 15;
            } else {
                type = 'halfloop';
                const diameter = 100 + Math.random() * 40;
                width = diameter;
                height = diameter;
            }
        } else {
            // Street mode: mixed obstacles
            const roll = Math.random();
            if (roll < 0.3) {
                type = 'ramp';
                width = 60 + Math.random() * 30;
                height = 25 + Math.random() * 15;
            } else if (roll < 0.55) {
                type = 'car';
                width = 70 + Math.random() * 20;
                height = 40 + Math.random() * 10;
            } else if (roll < 0.75) {
                type = 'barrel';
                width = 28;
                height = 32;
            } else if (roll < 0.9) {
                type = 'cone';
                width = 16;
                height = 24;
            } else {
                type = 'bus';
                width = 120 + Math.random() * 30;
                height = 50 + Math.random() * 10;
            }
        }

        this.obstacles.push({
            id: this.idCounter++,
            type: type || 'ramp',
            x: x,
            width: width,
            height: height,
        });
    }

    checkCollisions(bike) {
        const bikeLeft = bike.x - BIKE_HITBOX_W / 2;
        const bikeRight = bike.x + BIKE_HITBOX_W / 2;
        const bikeBottom = bike.worldY;

        for (const obs of this.obstacles) {
            if (this.cleared.has(obs.id)) continue;

            const obsLeft = obs.x - obs.width / 2;
            const obsRight = obs.x + obs.width / 2;

            // Check horizontal overlap
            if (bikeRight > obsLeft && bikeLeft < obsRight) {
                if (obs.type === 'sandDune' || obs.type === 'snowpile' || obs.type === 'mudPit' || obs.type === 'snowDrift' || obs.type === 'icePatch') {
                    if (bike.onGround && bike.vx > 50) {
                        if (bike.canJump === false) { this.cleared.add(obs.id); return 'cleared'; }
                        bike.worldY = obs.height + 1;
                        bike.vy = JUMP_FORCE + RAMP_BOOST * 0.8;
                        bike.onGround = false;
                        this.cleared.add(obs.id);
                        return 'ramp';
                    }
                } else if (obs.type === 'ramp' || obs.type === 'kicker' || obs.type === 'mountainRamp' || obs.type === 'iceRamp' || obs.type === 'dirtRamp' || obs.type === 'dirtHill' || obs.type === 'mudLog' || obs.type === 'lilyPad' || obs.type === 'crater' || obs.type === 'neonRamp') {
                    if (bike.onGround && bike.vx > 50) {
                        if (bike.canJump === false) { this.cleared.add(obs.id); return 'cleared'; }
                        bike.worldY = obs.height + 1;
                        bike.vy = JUMP_FORCE + RAMP_BOOST;
                        bike.onGround = false;
                        this.cleared.add(obs.id);
                        return 'ramp';
                    }
                } else if (obs.type === 'halfpipe') {
                    if (bike.onGround && bike.vx > 50) {
                        if (bike.canJump === false) { this.cleared.add(obs.id); return 'cleared'; }
                        bike.worldY = obs.height + 1;
                        bike.vy = JUMP_FORCE + RAMP_BOOST * 1.3;
                        bike.onGround = false;
                        this.cleared.add(obs.id);
                        return 'ramp';
                    }
                } else if (obs.type === 'loop') {
                    if (bike.onGround && bike.vx > 50) {
                        if (bike.canJump === false) { this.cleared.add(obs.id); return 'cleared'; }
                        bike.worldY = obs.height + 1;
                        bike.vy = JUMP_FORCE + RAMP_BOOST * 2.0;
                        bike.onGround = false;
                        this.cleared.add(obs.id);
                        return 'ramp';
                    }
                } else if (obs.type === 'halfloop') {
                    if (bike.onGround && bike.vx > 50) {
                        if (bike.canJump === false) { this.cleared.add(obs.id); return 'cleared'; }
                        bike.worldY = obs.height + 1;
                        bike.vy = JUMP_FORCE + RAMP_BOOST * 1.5;
                        bike.onGround = false;
                        this.cleared.add(obs.id);
                        return 'ramp';
                    }
                } else {
                    // Bike is above the obstacle — cleared it
                    if (bikeBottom >= obs.height) {
                        this.cleared.add(obs.id);
                        return 'cleared';
                    }
                    // Bike is at obstacle level — collision
                    if (bikeBottom < obs.height) {
                        this.cleared.add(obs.id);
                        return 'hit';
                    }
                }
            }
        }
        return null;
    }

    draw(ctx, camera) {
        for (const obs of this.obstacles) {
            const sx = camera.worldToScreenX(obs.x);
            const baseY = GROUND_SCREEN_Y;

            // Skip if off screen
            if (sx < -150 || sx > CANVAS_WIDTH + 150) continue;

            switch (obs.type) {
                case 'ramp': this.drawRamp(ctx, sx, baseY, obs); break;
                case 'car': this.drawCar(ctx, sx, baseY, obs); break;
                case 'barrel': this.drawBarrel(ctx, sx, baseY, obs); break;
                case 'cone': this.drawCone(ctx, sx, baseY, obs); break;
                case 'bus': this.drawBus(ctx, sx, baseY, obs); break;
                case 'halfpipe': this.drawHalfpipe(ctx, sx, baseY, obs); break;
                case 'kicker': this.drawKicker(ctx, sx, baseY, obs); break;
                case 'rail': this.drawRail(ctx, sx, baseY, obs); break;
                case 'stairset': this.drawStairset(ctx, sx, baseY, obs); break;
                case 'sandDune': this.drawSandDune(ctx, sx, baseY, obs); break;
                case 'tumbleweed': this.drawTumbleweed(ctx, sx, baseY, obs); break;
                case 'cactus': this.drawCactus(ctx, sx, baseY, obs); break;
                case 'mountainRamp': this.drawMountainRamp(ctx, sx, baseY, obs); break;
                case 'rock': this.drawRock(ctx, sx, baseY, obs); break;
                case 'hydrant': this.drawHydrant(ctx, sx, baseY, obs); break;
                case 'dumpster': this.drawDumpster(ctx, sx, baseY, obs); break;
                case 'log': this.drawLog(ctx, sx, baseY, obs); break;
                case 'stump': this.drawStump(ctx, sx, baseY, obs); break;
                case 'umbrella': this.drawUmbrella(ctx, sx, baseY, obs); break;
                case 'sandcastle': this.drawSandcastle(ctx, sx, baseY, obs); break;
                case 'iceRamp': this.drawIceRamp(ctx, sx, baseY, obs); break;
                case 'iceberg': this.drawIceberg(ctx, sx, baseY, obs); break;
                case 'snowpile': this.drawSnowpile(ctx, sx, baseY, obs); break;
                case 'snowDrift': this.drawSnowDrift(ctx, sx, baseY, obs); break;
                case 'icePatch': this.drawIcePatch(ctx, sx, baseY, obs); break;
                case 'frozenLog': this.drawFrozenLog(ctx, sx, baseY, obs); break;
                case 'tireStack': this.drawTireStack(ctx, sx, baseY, obs); break;
                case 'lavaRock': this.drawLavaRock(ctx, sx, baseY, obs); break;
                case 'acUnit': this.drawAcUnit(ctx, sx, baseY, obs); break;
                case 'vent': this.drawVent(ctx, sx, baseY, obs); break;
                case 'skylight': this.drawSkylight(ctx, sx, baseY, obs); break;
                case 'dirtHill': this.drawDirtHill(ctx, sx, baseY, obs); break;
                case 'mudPit': this.drawMudPit(ctx, sx, baseY, obs); break;
                case 'dirtRamp': this.drawDirtRamp(ctx, sx, baseY, obs); break;
                case 'boulder': this.drawBoulder(ctx, sx, baseY, obs); break;
                case 'mudLog': this.drawMudLog(ctx, sx, baseY, obs); break;
                case 'lilyPad': this.drawLilyPad(ctx, sx, baseY, obs); break;
                case 'swampStump': this.drawSwampStump(ctx, sx, baseY, obs); break;
                case 'asteroid': this.drawAsteroid(ctx, sx, baseY, obs); break;
                case 'crater': this.drawCrater(ctx, sx, baseY, obs); break;
                case 'spaceDebris': this.drawSpaceDebris(ctx, sx, baseY, obs); break;
                case 'neonRamp': this.drawNeonRamp(ctx, sx, baseY, obs); break;
                case 'hologram': this.drawHologram(ctx, sx, baseY, obs); break;
                case 'laserFence': this.drawLaserFence(ctx, sx, baseY, obs); break;
                case 'loop': this.drawLoop(ctx, sx, baseY, obs); break;
                case 'halfloop': this.drawHalfLoop(ctx, sx, baseY, obs); break;
            }
        }
    }

    drawGroundShadow(ctx, sx, baseY, w, h) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
        ctx.beginPath();
        ctx.ellipse(sx, baseY + 2, w * 0.6, 4, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawRamp(ctx, sx, baseY, obs) {
        this.drawGroundShadow(ctx, sx, baseY, obs.width, obs.height);

        // Gradient fill for depth
        const grad = ctx.createLinearGradient(sx - obs.width / 2, baseY, sx + obs.width / 2, baseY - obs.height);
        grad.addColorStop(0, '#338833');
        grad.addColorStop(0.5, '#44AA44');
        grad.addColorStop(1, '#55CC55');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2, baseY);
        ctx.lineTo(sx + obs.width / 2, baseY);
        ctx.lineTo(sx + obs.width / 2, baseY - obs.height);
        ctx.closePath();
        ctx.fill();

        // Front face (darker side)
        ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
        ctx.fillRect(sx + obs.width / 2 - 4, baseY - obs.height, 4, obs.height);

        // Surface stripes
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.lineWidth = 2;
        const stripes = 3;
        for (let i = 1; i <= stripes; i++) {
            const t = i / (stripes + 1);
            const lx = sx - obs.width / 2 + obs.width * t;
            const topY = baseY - obs.height * t;
            ctx.beginPath();
            ctx.moveTo(lx, baseY);
            ctx.lineTo(lx, topY + 3);
            ctx.stroke();
        }

        // Metal lip at top edge
        ctx.strokeStyle = '#CCCCCC';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx + obs.width / 2, baseY - obs.height);
        ctx.lineTo(sx + obs.width / 2 + 3, baseY - obs.height - 2);
        ctx.stroke();
        ctx.lineCap = 'butt';

        // Arrow
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('\u25B2', sx + obs.width * 0.25, baseY - obs.height * 0.4);
        ctx.textAlign = 'left';

        // --- TEXTURE: Grip tape dots (surface noise) ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
        for (let i = 0; i < 12; i++) {
            const t = (i + 1) / 13;
            const dx = sx - obs.width / 2 + obs.width * t;
            const dy = baseY - obs.height * t * 0.8 + Math.sin(obs.x + i * 3.7) * 3;
            ctx.fillRect(dx, dy, 1.5, 1.5);
        }
        // --- TEXTURE: Worn rubber marks (dark streaks on surface) ---
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.1, baseY - obs.height * 0.15);
        ctx.lineTo(sx + obs.width * 0.15, baseY - obs.height * 0.35);
        ctx.stroke();
        // --- TEXTURE: Metal bolts at base ---
        ctx.fillStyle = '#AAAAAA';
        for (let i = 0; i < 3; i++) {
            const bx = sx - obs.width / 2 + 8 + i * (obs.width * 0.35);
            ctx.beginPath();
            ctx.arc(bx, baseY - 3, 2, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.fillStyle = '#777777';
        for (let i = 0; i < 3; i++) {
            const bx = sx - obs.width / 2 + 8 + i * (obs.width * 0.35);
            ctx.beginPath();
            ctx.arc(bx, baseY - 3, 1, 0, Math.PI * 2);
            ctx.fill();
        }
        // --- TEXTURE: Bottom-right shadow for depth ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
        ctx.beginPath();
        ctx.moveTo(sx + obs.width / 2, baseY);
        ctx.lineTo(sx + obs.width / 2, baseY - obs.height);
        ctx.lineTo(sx + obs.width / 2 - 6, baseY - obs.height + 4);
        ctx.lineTo(sx + obs.width / 2 - 6, baseY);
        ctx.closePath();
        ctx.fill();
    }

    drawCar(ctx, sx, baseY, obs) {
        const carColors = ['#CC3333', '#3355CC', '#DDDDDD', '#222222', '#CC8800'];
        const color = carColors[obs.id % carColors.length];

        this.drawGroundShadow(ctx, sx, baseY, obs.width, obs.height);

        const bodyH = obs.height * 0.55;
        const bodyY = baseY - bodyH;
        const cabinW = obs.width * 0.55;
        const cabinH = obs.height * 0.4;
        const r = 4; // corner radius

        // Car body with rounded corners
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2 + r, bodyY);
        ctx.lineTo(sx + obs.width / 2 - r, bodyY);
        ctx.arcTo(sx + obs.width / 2, bodyY, sx + obs.width / 2, bodyY + r, r);
        ctx.lineTo(sx + obs.width / 2, baseY);
        ctx.lineTo(sx - obs.width / 2, baseY);
        ctx.lineTo(sx - obs.width / 2, bodyY + r);
        ctx.arcTo(sx - obs.width / 2, bodyY, sx - obs.width / 2 + r, bodyY, r);
        ctx.closePath();
        ctx.fill();

        // Body highlight (top edge)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.fillRect(sx - obs.width / 2 + 2, bodyY + 1, obs.width - 4, 3);

        // Cabin / roof with rounded top
        ctx.fillStyle = color;
        const cabX = sx - cabinW / 2 + 5;
        ctx.beginPath();
        ctx.moveTo(cabX, bodyY);
        ctx.lineTo(cabX + 3, bodyY - cabinH + 3);
        ctx.arcTo(cabX + 3, bodyY - cabinH, cabX + 6, bodyY - cabinH, 3);
        ctx.lineTo(cabX + cabinW - 6, bodyY - cabinH);
        ctx.arcTo(cabX + cabinW - 3, bodyY - cabinH, cabX + cabinW - 3, bodyY - cabinH + 3, 3);
        ctx.lineTo(cabX + cabinW, bodyY);
        ctx.closePath();
        ctx.fill();

        // Windshield
        ctx.fillStyle = 'rgba(150, 200, 255, 0.7)';
        ctx.fillRect(sx + cabinW * 0.2, bodyY - cabinH + 3, cabinW * 0.25, cabinH - 6);

        // Rear window
        ctx.fillRect(sx - cabinW / 2 + 8, bodyY - cabinH + 3, cabinW * 0.2, cabinH - 6);

        // Front bumper
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.fillRect(sx + obs.width / 2 - 3, bodyY + 2, 3, bodyH - 4);

        // Rear bumper
        ctx.fillRect(sx - obs.width / 2, bodyY + 2, 3, bodyH - 4);

        // Wheels with tread
        const wheelR = 8;
        for (const wx of [sx - obs.width * 0.3, sx + obs.width * 0.3]) {
            // Tire
            ctx.fillStyle = '#111111';
            ctx.beginPath();
            ctx.arc(wx, baseY, wheelR, 0, Math.PI * 2);
            ctx.fill();
            // Rim
            ctx.fillStyle = '#999999';
            ctx.beginPath();
            ctx.arc(wx, baseY, 4, 0, Math.PI * 2);
            ctx.fill();
            // Hub
            ctx.fillStyle = '#666666';
            ctx.beginPath();
            ctx.arc(wx, baseY, 2, 0, Math.PI * 2);
            ctx.fill();
        }

        // Headlights (circular glow)
        ctx.fillStyle = '#FFFF88';
        ctx.beginPath();
        ctx.arc(sx + obs.width / 2 - 2, bodyY + 7, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 200, 0.3)';
        ctx.beginPath();
        ctx.arc(sx + obs.width / 2 - 2, bodyY + 7, 5, 0, Math.PI * 2);
        ctx.fill();

        // Taillights (circular)
        ctx.fillStyle = '#FF3333';
        ctx.beginPath();
        ctx.arc(sx - obs.width / 2 + 2, bodyY + 7, 3, 0, Math.PI * 2);
        ctx.fill();

        // --- TEXTURE: Window reflections (white diagonal lines) ---
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 1;
        // Windshield reflection
        const wsX = sx + cabinW * 0.2;
        const wsY = bodyY - cabinH + 3;
        ctx.beginPath();
        ctx.moveTo(wsX + 2, wsY + cabinH - 8);
        ctx.lineTo(wsX + cabinW * 0.2, wsY + 2);
        ctx.stroke();
        // Rear window reflection
        const rwX = sx - cabinW / 2 + 8;
        ctx.beginPath();
        ctx.moveTo(rwX + 2, wsY + cabinH - 8);
        ctx.lineTo(rwX + cabinW * 0.15, wsY + 2);
        ctx.stroke();
        // --- TEXTURE: Door line ---
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.15)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx, bodyY + 2);
        ctx.lineTo(sx, baseY - 4);
        ctx.stroke();
        // --- TEXTURE: Door handle ---
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.fillRect(sx + 3, bodyY + bodyH * 0.35, 5, 2);
        // --- TEXTURE: License plate (rear) ---
        ctx.fillStyle = '#EEEEEE';
        ctx.fillRect(sx - obs.width / 2 + 1, bodyY + bodyH * 0.5, 8, 4);
        ctx.fillStyle = '#333333';
        ctx.fillRect(sx - obs.width / 2 + 2, bodyY + bodyH * 0.5 + 1, 6, 2);
        // --- TEXTURE: Paint scratches ---
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.15, bodyY + bodyH * 0.3);
        ctx.lineTo(sx + obs.width * 0.1, bodyY + bodyH * 0.35);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx + obs.width * 0.05, bodyY + bodyH * 0.6);
        ctx.lineTo(sx + obs.width * 0.25, bodyY + bodyH * 0.55);
        ctx.stroke();
        // --- TEXTURE: Wheel spoke details ---
        ctx.strokeStyle = '#888888';
        ctx.lineWidth = 0.7;
        for (const wx of [sx - obs.width * 0.3, sx + obs.width * 0.3]) {
            for (let a = 0; a < 4; a++) {
                const angle = (a / 4) * Math.PI * 2;
                ctx.beginPath();
                ctx.moveTo(wx, baseY);
                ctx.lineTo(wx + Math.cos(angle) * 3.5, baseY + Math.sin(angle) * 3.5);
                ctx.stroke();
            }
        }
        // --- TEXTURE: Bottom shadow for depth ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.fillRect(sx - obs.width / 2 + 2, baseY - 3, obs.width - 4, 3);
    }

    drawBarrel(ctx, sx, baseY, obs) {
        this.drawGroundShadow(ctx, sx, baseY, obs.width, obs.height);
        // Orange barrel with black stripes
        ctx.fillStyle = '#DD6600';
        ctx.beginPath();
        ctx.ellipse(sx, baseY - obs.height / 2, obs.width / 2, obs.height / 2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Black stripes
        ctx.strokeStyle = '#222222';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2, baseY - obs.height * 0.35);
        ctx.lineTo(sx + obs.width / 2, baseY - obs.height * 0.35);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2, baseY - obs.height * 0.65);
        ctx.lineTo(sx + obs.width / 2, baseY - obs.height * 0.65);
        ctx.stroke();

        // Highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.beginPath();
        ctx.ellipse(sx - 3, baseY - obs.height * 0.6, 5, 8, -0.2, 0, Math.PI * 2);
        ctx.fill();

        // --- TEXTURE: Metal band rivets (small circles along stripes) ---
        ctx.fillStyle = '#AA5500';
        for (let i = 0; i < 4; i++) {
            const rx = sx - obs.width / 2 + 4 + i * (obs.width / 4);
            ctx.beginPath();
            ctx.arc(rx, baseY - obs.height * 0.35, 1.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(rx, baseY - obs.height * 0.65, 1.5, 0, Math.PI * 2);
            ctx.fill();
        }
        // --- TEXTURE: Rust patches (brown spots) ---
        ctx.fillStyle = 'rgba(139, 69, 19, 0.3)';
        ctx.beginPath();
        ctx.ellipse(sx + obs.width * 0.2, baseY - obs.height * 0.45, 3, 2, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(sx - obs.width * 0.15, baseY - obs.height * 0.25, 2, 3, -0.2, 0, Math.PI * 2);
        ctx.fill();
        // --- TEXTURE: Dent shadows (curved lines) ---
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(sx + obs.width * 0.1, baseY - obs.height * 0.5, 4, 0.5, 2.5);
        ctx.stroke();
        // --- TEXTURE: Surface noise (small dots for material) ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
        for (let i = 0; i < 6; i++) {
            const nx = sx + Math.sin(obs.x + i * 2.1) * obs.width * 0.3;
            const ny = baseY - obs.height * 0.2 - i * (obs.height * 0.1);
            ctx.fillRect(nx, ny, 1, 1);
        }
    }

    drawCone(ctx, sx, baseY, obs) {
        this.drawGroundShadow(ctx, sx, baseY, obs.width, obs.height);
        // Orange traffic cone
        ctx.fillStyle = '#FF6600';
        ctx.beginPath();
        ctx.moveTo(sx, baseY - obs.height);
        ctx.lineTo(sx - obs.width / 2, baseY);
        ctx.lineTo(sx + obs.width / 2, baseY);
        ctx.closePath();
        ctx.fill();

        // White reflective stripe
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        const stripeY = baseY - obs.height * 0.5;
        const stripeW = obs.width * 0.4;
        ctx.fillRect(sx - stripeW / 2, stripeY, stripeW, 4);

        // Base
        ctx.fillStyle = '#DD5500';
        ctx.fillRect(sx - obs.width / 2 - 3, baseY - 4, obs.width + 6, 4);

        // --- TEXTURE: Reflective stripe glow (second stripe + glow effect) ---
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        const stripe2Y = baseY - obs.height * 0.3;
        const stripe2W = obs.width * 0.55;
        ctx.fillRect(sx - stripe2W / 2, stripe2Y, stripe2W, 3);
        // Stripe highlight glow
        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.fillRect(sx - stripeW / 2 - 1, stripeY - 1, stripeW + 2, 6);
        // --- TEXTURE: Scuff marks at base ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
        ctx.fillRect(sx - obs.width / 2, baseY - 5, 4, 2);
        ctx.fillRect(sx + obs.width / 2 - 4, baseY - 6, 3, 2);
        // --- TEXTURE: Surface ridges (vertical lines on cone) ---
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(sx - 2, baseY - obs.height * 0.85);
        ctx.lineTo(sx - obs.width * 0.2, baseY - 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx + 2, baseY - obs.height * 0.85);
        ctx.lineTo(sx + obs.width * 0.2, baseY - 2);
        ctx.stroke();
        // --- TEXTURE: Top tip highlight ---
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.beginPath();
        ctx.arc(sx, baseY - obs.height + 2, 2, 0, Math.PI * 2);
        ctx.fill();
    }

    drawBus(ctx, sx, baseY, obs) {
        this.drawGroundShadow(ctx, sx, baseY, obs.width, obs.height);
        // Big yellow school bus
        const bodyH = obs.height * 0.65;
        const bodyY = baseY - bodyH;

        // Body
        ctx.fillStyle = '#DDAA00';
        ctx.fillRect(sx - obs.width / 2, bodyY, obs.width, bodyH);

        // Roof
        ctx.fillStyle = '#CC9900';
        const roofH = obs.height * 0.3;
        ctx.fillRect(sx - obs.width / 2 + 5, bodyY - roofH, obs.width - 10, roofH);

        // Windows
        ctx.fillStyle = 'rgba(150, 200, 255, 0.7)';
        const winCount = Math.floor(obs.width / 18);
        for (let i = 0; i < winCount; i++) {
            const wx = sx - obs.width / 2 + 12 + i * 17;
            ctx.fillRect(wx, bodyY - roofH + 4, 10, roofH - 8);
        }

        // Black stripe
        ctx.fillStyle = '#333333';
        ctx.fillRect(sx - obs.width / 2, bodyY + bodyH * 0.7, obs.width, 4);

        // STOP sign
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(sx - obs.width / 2 - 3, bodyY + 5, 8, 12);

        // Wheels
        ctx.fillStyle = '#111111';
        ctx.beginPath();
        ctx.arc(sx - obs.width * 0.35, baseY, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx + obs.width * 0.35, baseY, 8, 0, Math.PI * 2);
        ctx.fill();

        // Front light
        ctx.fillStyle = '#FFFF88';
        ctx.fillRect(sx + obs.width / 2 - 3, bodyY + 6, 3, 8);

        // --- TEXTURE: Window reflections (diagonal white lines) ---
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 1;
        for (let i = 0; i < winCount; i++) {
            const wx = sx - obs.width / 2 + 12 + i * 17;
            ctx.beginPath();
            ctx.moveTo(wx + 2, bodyY - roofH + roofH - 10);
            ctx.lineTo(wx + 8, bodyY - roofH + 6);
            ctx.stroke();
        }
        // --- TEXTURE: Door panel lines ---
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.15)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx + obs.width / 2 - 18, bodyY + 2);
        ctx.lineTo(sx + obs.width / 2 - 18, baseY - 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx + obs.width / 2 - 20, bodyY + 2);
        ctx.lineTo(sx + obs.width / 2 - 20, baseY - 2);
        ctx.stroke();
        // --- TEXTURE: Route number ---
        ctx.fillStyle = '#333333';
        ctx.font = 'bold 7px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('42', sx, bodyY - roofH - 2);
        ctx.textAlign = 'left';
        // --- TEXTURE: Exhaust pipe ---
        ctx.fillStyle = '#444444';
        ctx.fillRect(sx - obs.width / 2 - 2, baseY - 6, 4, 3);
        ctx.fillStyle = 'rgba(100, 100, 100, 0.3)';
        ctx.beginPath();
        ctx.arc(sx - obs.width / 2 - 1, baseY - 8, 3, 0, Math.PI * 2);
        ctx.fill();
        // --- TEXTURE: Wheel well shadows ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.beginPath();
        ctx.arc(sx - obs.width * 0.35, baseY - 2, 10, Math.PI, 0);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx + obs.width * 0.35, baseY - 2, 10, Math.PI, 0);
        ctx.fill();
        // --- TEXTURE: Wheel rims ---
        ctx.fillStyle = '#777777';
        ctx.beginPath();
        ctx.arc(sx - obs.width * 0.35, baseY, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx + obs.width * 0.35, baseY, 4, 0, Math.PI * 2);
        ctx.fill();
        // --- TEXTURE: Body panel seam ---
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2, bodyY + bodyH * 0.4);
        ctx.lineTo(sx + obs.width / 2, bodyY + bodyH * 0.4);
        ctx.stroke();
    }

    drawHalfpipe(ctx, sx, baseY, obs) {
        const w = obs.width;
        const h = obs.height;

        // Halfpipe body (U-shape)
        ctx.fillStyle = '#888899';
        ctx.beginPath();
        ctx.moveTo(sx - w / 2, baseY - h);
        ctx.lineTo(sx - w / 2, baseY);
        ctx.quadraticCurveTo(sx, baseY - h * 0.15, sx + w / 2, baseY);
        ctx.lineTo(sx + w / 2, baseY - h);
        ctx.lineTo(sx + w / 2 - 8, baseY - h);
        ctx.lineTo(sx + w / 2 - 8, baseY - 5);
        ctx.quadraticCurveTo(sx, baseY - h * 0.25, sx - w / 2 + 8, baseY - 5);
        ctx.lineTo(sx - w / 2 + 8, baseY - h);
        ctx.closePath();
        ctx.fill();

        // Coping (metal lip at top)
        ctx.strokeStyle = '#CCCCCC';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx - w / 2 - 2, baseY - h);
        ctx.lineTo(sx - w / 2 + 12, baseY - h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx + w / 2 + 2, baseY - h);
        ctx.lineTo(sx + w / 2 - 12, baseY - h);
        ctx.stroke();

        // Surface texture lines
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.15)';
        ctx.lineWidth = 1;
        for (let i = 1; i <= 3; i++) {
            const t = i / 4;
            ctx.beginPath();
            ctx.moveTo(sx - w / 2 + 8, baseY - h * t);
            ctx.quadraticCurveTo(sx, baseY - h * 0.25 + h * t * 0.3, sx + w / 2 - 8, baseY - h * t);
            ctx.stroke();
        }

        // --- TEXTURE: Concrete speckles (surface noise) ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        for (let i = 0; i < 10; i++) {
            const spx = sx - w / 2 + 12 + Math.sin(obs.x + i * 2.3) * (w * 0.35);
            const spy = baseY - h * 0.3 - i * (h * 0.06);
            ctx.fillRect(spx, spy, 1.5, 1.5);
        }
        // --- TEXTURE: Grinding marks (bright streaks on coping) ---
        ctx.strokeStyle = 'rgba(200, 210, 220, 0.5)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sx - w / 2 + 2, baseY - h + 1);
        ctx.lineTo(sx - w / 2 + 8, baseY - h + 1);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx + w / 2 - 9, baseY - h + 1);
        ctx.lineTo(sx + w / 2 - 3, baseY - h + 1);
        ctx.stroke();
        // --- TEXTURE: Spray paint tags (small colored rectangles) ---
        ctx.fillStyle = 'rgba(255, 50, 50, 0.25)';
        ctx.fillRect(sx - w / 2 + 2, baseY - h * 0.6, 6, 4);
        ctx.fillStyle = 'rgba(50, 100, 255, 0.2)';
        ctx.fillRect(sx + w / 2 - 10, baseY - h * 0.5, 5, 3);
        ctx.fillStyle = 'rgba(50, 220, 50, 0.2)';
        ctx.fillRect(sx - 3, baseY - h * 0.15, 7, 4);
        // --- TEXTURE: Edge wear marks ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
        ctx.fillRect(sx - w / 2, baseY - 3, 8, 3);
        ctx.fillRect(sx + w / 2 - 8, baseY - 3, 8, 3);
    }

    drawKicker(ctx, sx, baseY, obs) {
        // Angled wedge ramp (orange/yellow)
        ctx.fillStyle = '#DD8800';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2, baseY);
        ctx.lineTo(sx + obs.width / 2, baseY);
        ctx.lineTo(sx + obs.width / 2, baseY - obs.height);
        ctx.closePath();
        ctx.fill();

        // Top surface highlight
        ctx.strokeStyle = '#FFAA00';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2, baseY);
        ctx.lineTo(sx + obs.width / 2, baseY - obs.height);
        ctx.stroke();

        // Side stripe
        ctx.fillStyle = '#CC7700';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2, baseY);
        ctx.lineTo(sx + obs.width / 2, baseY);
        ctx.lineTo(sx + obs.width / 2, baseY - obs.height);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#DD8800';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2 + 3, baseY - 2);
        ctx.lineTo(sx + obs.width / 2 - 2, baseY - 2);
        ctx.lineTo(sx + obs.width / 2 - 2, baseY - obs.height + 3);
        ctx.closePath();
        ctx.fill();

        // --- TEXTURE: Plywood grain (wavy lines along surface) ---
        ctx.strokeStyle = 'rgba(100, 60, 0, 0.15)';
        ctx.lineWidth = 0.7;
        for (let i = 0; i < 4; i++) {
            const t = (i + 1) / 5;
            const gx1 = sx - obs.width / 2 + obs.width * t;
            const gy1 = baseY - obs.height * t;
            ctx.beginPath();
            ctx.moveTo(gx1 - 3, gy1 + 2);
            ctx.quadraticCurveTo(gx1, gy1 - 1, gx1 + 3, gy1 + 1);
            ctx.stroke();
        }
        // --- TEXTURE: Worn edge marks (dark patches on surface edge) ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
        ctx.beginPath();
        ctx.moveTo(sx + obs.width / 2, baseY - obs.height);
        ctx.lineTo(sx + obs.width / 2, baseY - obs.height + 4);
        ctx.lineTo(sx + obs.width / 2 - 5, baseY - obs.height + 6);
        ctx.closePath();
        ctx.fill();
        // --- TEXTURE: Surface noise dots ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
        for (let i = 0; i < 5; i++) {
            const dx = sx - obs.width * 0.1 + i * (obs.width * 0.15);
            const dy = baseY - obs.height * 0.2 - i * (obs.height * 0.12);
            ctx.fillRect(dx, dy, 1, 1);
        }
        // --- TEXTURE: Ground contact shadow ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.beginPath();
        ctx.ellipse(sx, baseY + 1, obs.width * 0.4, 3, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawRail(ctx, sx, baseY, obs) {
        const w = obs.width;
        const h = obs.height;
        const postCount = Math.max(2, Math.floor(w / 50));

        // Support posts
        ctx.fillStyle = '#555555';
        for (let i = 0; i < postCount; i++) {
            const px = sx - w / 2 + (i / (postCount - 1)) * w;
            ctx.fillRect(px - 3, baseY - h, 6, h);
        }

        // Rail bar (metallic)
        ctx.strokeStyle = '#BBBBBB';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx - w / 2, baseY - h);
        ctx.lineTo(sx + w / 2, baseY - h);
        ctx.stroke();

        // Rail highlight
        ctx.strokeStyle = '#DDDDDD';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sx - w / 2, baseY - h - 2);
        ctx.lineTo(sx + w / 2, baseY - h - 2);
        ctx.stroke();

        // Post base plates
        ctx.fillStyle = '#444444';
        for (let i = 0; i < postCount; i++) {
            const px = sx - w / 2 + (i / (postCount - 1)) * w;
            ctx.fillRect(px - 6, baseY - 3, 12, 3);
        }

        // --- TEXTURE: Grinding marks (bright streaks on rail) ---
        ctx.strokeStyle = 'rgba(220, 230, 240, 0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx - w * 0.3, baseY - h);
        ctx.lineTo(sx - w * 0.1, baseY - h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx + w * 0.05, baseY - h);
        ctx.lineTo(sx + w * 0.2, baseY - h);
        ctx.stroke();
        // --- TEXTURE: Bolts at joints (where posts meet rail) ---
        ctx.fillStyle = '#888888';
        for (let i = 0; i < postCount; i++) {
            const px = sx - w / 2 + (i / (postCount - 1)) * w;
            ctx.beginPath();
            ctx.arc(px, baseY - h, 2.5, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.fillStyle = '#666666';
        for (let i = 0; i < postCount; i++) {
            const px = sx - w / 2 + (i / (postCount - 1)) * w;
            ctx.beginPath();
            ctx.arc(px, baseY - h, 1.2, 0, Math.PI * 2);
            ctx.fill();
        }
        // --- TEXTURE: Slight rust on posts ---
        ctx.fillStyle = 'rgba(139, 90, 43, 0.2)';
        for (let i = 0; i < postCount; i++) {
            const px = sx - w / 2 + (i / (postCount - 1)) * w;
            ctx.fillRect(px - 2, baseY - h * 0.4, 3, 4);
        }
        // --- TEXTURE: Ground contact shadow ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
        ctx.beginPath();
        ctx.ellipse(sx, baseY + 2, w * 0.5, 3, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawStairset(ctx, sx, baseY, obs) {
        const w = obs.width;
        const h = obs.height;
        const steps = 5;
        const stepW = w / steps;
        const stepH = h / steps;

        // Steps (descending from left to right)
        for (let i = 0; i < steps; i++) {
            const stepX = sx - w / 2 + i * stepW;
            const stepY = baseY - h + i * stepH;

            // Step top
            ctx.fillStyle = '#999999';
            ctx.fillRect(stepX, stepY, stepW + 1, stepH + 1);

            // Step face (lighter)
            ctx.fillStyle = '#AAAAAA';
            ctx.fillRect(stepX, stepY, stepW + 1, 4);

            // Step edge line
            ctx.strokeStyle = '#777777';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(stepX, stepY);
            ctx.lineTo(stepX + stepW + 1, stepY);
            ctx.stroke();
        }

        // Side wall
        ctx.fillStyle = '#888888';
        ctx.beginPath();
        ctx.moveTo(sx - w / 2, baseY - h);
        ctx.lineTo(sx - w / 2, baseY);
        ctx.lineTo(sx - w / 2 + 4, baseY);
        ctx.lineTo(sx - w / 2 + 4, baseY - h);
        ctx.closePath();
        ctx.fill();

        // Handrail
        ctx.strokeStyle = '#CCCCCC';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx - w / 2, baseY - h - 12);
        ctx.lineTo(sx + w / 2, baseY - 12);
        ctx.stroke();

        // --- TEXTURE: Concrete speckles on steps ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
        for (let i = 0; i < steps; i++) {
            const stepX = sx - w / 2 + i * stepW;
            const stepY2 = baseY - h + i * stepH;
            for (let j = 0; j < 3; j++) {
                ctx.fillRect(stepX + 3 + j * (stepW * 0.3), stepY2 + 5 + j * 2, 1, 1);
            }
        }
        // --- TEXTURE: Worn edges (lighter marks on step nosings) ---
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        for (let i = 0; i < steps; i++) {
            const stepX = sx - w / 2 + i * stepW;
            const stepY2 = baseY - h + i * stepH;
            ctx.fillRect(stepX + 1, stepY2 + 1, stepW - 2, 2);
        }
        // --- TEXTURE: Handrail shadow ---
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(sx - w / 2 + 2, baseY - h - 10);
        ctx.lineTo(sx + w / 2 + 2, baseY - 10);
        ctx.stroke();
        // --- TEXTURE: Handrail highlight ---
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx - w / 2, baseY - h - 13);
        ctx.lineTo(sx + w / 2, baseY - 13);
        ctx.stroke();
        ctx.lineCap = 'butt';
        // --- TEXTURE: Ground contact shadow ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
        ctx.beginPath();
        ctx.ellipse(sx, baseY + 2, w * 0.5, 3, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawSandDune(ctx, sx, baseY, obs) {
        ctx.fillStyle = '#D4A856';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2, baseY);
        ctx.quadraticCurveTo(sx, baseY - obs.height * 1.3, sx + obs.width / 2, baseY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#C49846';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2 + 5, baseY);
        ctx.quadraticCurveTo(sx + 5, baseY - obs.height * 1.1, sx + obs.width / 2 - 5, baseY);
        ctx.closePath();
        ctx.fill();

        // --- TEXTURE: Sand ripple lines ---
        ctx.strokeStyle = 'rgba(180, 140, 60, 0.3)';
        ctx.lineWidth = 0.7;
        for (let i = 0; i < 5; i++) {
            const ry = baseY - obs.height * 0.15 - i * (obs.height * 0.15);
            const rw = obs.width * (0.4 - i * 0.06);
            ctx.beginPath();
            ctx.moveTo(sx - rw, ry);
            ctx.quadraticCurveTo(sx, ry - 2, sx + rw, ry);
            ctx.stroke();
        }
        // --- TEXTURE: Small pebbles ---
        ctx.fillStyle = 'rgba(120, 90, 40, 0.4)';
        for (let i = 0; i < 4; i++) {
            const px = sx - obs.width * 0.3 + i * (obs.width * 0.2);
            const py = baseY - 3 - Math.sin(obs.x + i * 1.5) * 2;
            ctx.beginPath();
            ctx.arc(px, py, 1.5, 0, Math.PI * 2);
            ctx.fill();
        }
        // --- TEXTURE: Wind-blown texture (light streaks on windward side) ---
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.3, baseY - obs.height * 0.5);
        ctx.lineTo(sx - obs.width * 0.1, baseY - obs.height * 0.7);
        ctx.stroke();
        // --- TEXTURE: Ground contact shadow ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.beginPath();
        ctx.ellipse(sx, baseY + 2, obs.width * 0.45, 3, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawTumbleweed(ctx, sx, baseY, obs) {
        ctx.strokeStyle = '#8B7355';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sx, baseY - obs.height / 2, obs.width / 2, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(sx, baseY - obs.height / 2);
            ctx.lineTo(sx + Math.cos(a) * obs.width * 0.4, baseY - obs.height / 2 + Math.sin(a) * obs.height * 0.4);
            ctx.stroke();
        }
        ctx.fillStyle = '#8B7355';
        ctx.globalAlpha = 0.3;
        ctx.beginPath();
        ctx.arc(sx, baseY - obs.height / 2, obs.width / 2 - 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // --- TEXTURE: Additional twig details ---
        ctx.strokeStyle = '#7A6245';
        ctx.lineWidth = 0.7;
        for (let i = 0; i < 4; i++) {
            const a = (i / 4) * Math.PI * 2 + 0.4;
            ctx.beginPath();
            ctx.moveTo(sx + Math.cos(a) * obs.width * 0.15, baseY - obs.height / 2 + Math.sin(a) * obs.height * 0.15);
            ctx.lineTo(sx + Math.cos(a) * obs.width * 0.35, baseY - obs.height / 2 + Math.sin(a) * obs.height * 0.35);
            ctx.stroke();
        }
        // --- TEXTURE: Dry leaf specks ---
        ctx.fillStyle = 'rgba(100, 80, 50, 0.3)';
        for (let i = 0; i < 3; i++) {
            const dx = sx + Math.sin(obs.x + i * 2.3) * obs.width * 0.2;
            const dy = baseY - obs.height / 2 + Math.cos(obs.x + i * 1.7) * obs.height * 0.2;
            ctx.fillRect(dx, dy, 1.5, 1.5);
        }
        // --- TEXTURE: Ground contact shadow ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.beginPath();
        ctx.ellipse(sx, baseY + 1, obs.width * 0.4, 2, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawCactus(ctx, sx, baseY, obs) {
        this.drawGroundShadow(ctx, sx, baseY, obs.width * 1.5, obs.height);
        const w = obs.width;
        const h = obs.height;
        const trunkW = w * 0.35;

        // Main trunk with rounded top
        ctx.fillStyle = '#2D8B2D';
        ctx.beginPath();
        ctx.moveTo(sx - trunkW, baseY);
        ctx.lineTo(sx - trunkW, baseY - h + trunkW);
        ctx.arc(sx, baseY - h + trunkW, trunkW, Math.PI, 0);
        ctx.lineTo(sx + trunkW, baseY);
        ctx.closePath();
        ctx.fill();

        // Left arm with rounded tip
        const laY = baseY - h * 0.65;
        const laW = w * 0.22;
        ctx.beginPath();
        ctx.moveTo(sx - trunkW, laY);
        ctx.lineTo(sx - trunkW - w * 0.35, laY);
        ctx.lineTo(sx - trunkW - w * 0.35, laY - h * 0.25 + laW);
        ctx.arc(sx - trunkW - w * 0.35 + laW, laY - h * 0.25 + laW, laW, Math.PI, 0);
        ctx.lineTo(sx - trunkW - w * 0.35 + laW * 2, laY);
        ctx.closePath();
        ctx.fill();

        // Right arm with rounded tip
        const raY = baseY - h * 0.45;
        ctx.beginPath();
        ctx.moveTo(sx + trunkW, raY);
        ctx.lineTo(sx + trunkW + w * 0.35, raY);
        ctx.lineTo(sx + trunkW + w * 0.35, raY - h * 0.2 + laW);
        ctx.arc(sx + trunkW + w * 0.35 - laW, raY - h * 0.2 + laW, laW, 0, Math.PI, true);
        ctx.lineTo(sx + trunkW + w * 0.35 - laW * 2, raY);
        ctx.closePath();
        ctx.fill();

        // Trunk highlight
        ctx.fillStyle = '#3DAD3D';
        ctx.fillRect(sx - trunkW * 0.3, baseY - h + trunkW + 2, trunkW * 0.3, h - trunkW - 4);

        // Spines
        ctx.strokeStyle = '#1A6B1A';
        ctx.lineWidth = 1;
        for (let i = 0; i < 5; i++) {
            const sy2 = baseY - h * 0.2 - i * h * 0.15;
            // Left spines
            ctx.beginPath();
            ctx.moveTo(sx - trunkW, sy2);
            ctx.lineTo(sx - trunkW - 4, sy2 - 3);
            ctx.stroke();
            // Right spines
            ctx.beginPath();
            ctx.moveTo(sx + trunkW, sy2);
            ctx.lineTo(sx + trunkW + 4, sy2 - 3);
            ctx.stroke();
        }

        // --- TEXTURE: Additional spine details (small radiating lines) ---
        ctx.strokeStyle = 'rgba(20, 80, 20, 0.5)';
        ctx.lineWidth = 0.5;
        for (let i = 0; i < 4; i++) {
            const sy2 = baseY - h * 0.3 - i * h * 0.13;
            // Diagonal spines
            ctx.beginPath();
            ctx.moveTo(sx - trunkW, sy2);
            ctx.lineTo(sx - trunkW - 5, sy2 + 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(sx + trunkW, sy2);
            ctx.lineTo(sx + trunkW + 5, sy2 + 2);
            ctx.stroke();
        }
        // --- TEXTURE: Vertical segment lines (cactus ridges) ---
        ctx.strokeStyle = 'rgba(30, 100, 30, 0.2)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(sx - trunkW * 0.5, baseY - 4);
        ctx.lineTo(sx - trunkW * 0.5, baseY - h + trunkW + 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx + trunkW * 0.5, baseY - 4);
        ctx.lineTo(sx + trunkW * 0.5, baseY - h + trunkW + 2);
        ctx.stroke();
        // --- TEXTURE: Highlight on trunk top ---
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.beginPath();
        ctx.arc(sx, baseY - h + trunkW, trunkW * 0.6, Math.PI, 0);
        ctx.fill();
        // --- TEXTURE: Surface dots (pores) ---
        ctx.fillStyle = 'rgba(20, 80, 20, 0.15)';
        for (let i = 0; i < 5; i++) {
            const dy = baseY - h * 0.25 - i * h * 0.12;
            ctx.fillRect(sx - 1, dy, 1.5, 1.5);
        }
    }

    drawMountainRamp(ctx, sx, baseY, obs) {
        ctx.fillStyle = '#777777';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2, baseY);
        ctx.lineTo(sx + obs.width / 2, baseY);
        ctx.lineTo(sx + obs.width / 2, baseY - obs.height);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#888888';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2 + 5, baseY - 3);
        ctx.lineTo(sx + obs.width / 2 - 3, baseY - 3);
        ctx.lineTo(sx + obs.width / 2 - 3, baseY - obs.height + 5);
        ctx.closePath();
        ctx.fill();

        // --- TEXTURE: Rock surface speckles ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        for (let i = 0; i < 8; i++) {
            const t = (i + 1) / 9;
            const dx = sx - obs.width / 2 + obs.width * t;
            const dy = baseY - obs.height * t * 0.7 + Math.sin(obs.x + i * 2.1) * 3;
            ctx.fillRect(dx, dy, 1.5, 1.5);
        }
        // --- TEXTURE: Stone layer lines ---
        ctx.strokeStyle = 'rgba(100, 100, 100, 0.2)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.2, baseY - obs.height * 0.3);
        ctx.lineTo(sx + obs.width * 0.3, baseY - obs.height * 0.5);
        ctx.stroke();
        // --- TEXTURE: Top highlight edge ---
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2 + 2, baseY - 1);
        ctx.lineTo(sx + obs.width / 2 - 2, baseY - obs.height + 3);
        ctx.stroke();
        // --- TEXTURE: Ground contact shadow ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
        ctx.beginPath();
        ctx.ellipse(sx, baseY + 2, obs.width * 0.45, 3, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawRock(ctx, sx, baseY, obs) {
        ctx.fillStyle = '#777777';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.4, baseY);
        ctx.lineTo(sx - obs.width * 0.5, baseY - obs.height * 0.5);
        ctx.lineTo(sx - obs.width * 0.2, baseY - obs.height);
        ctx.lineTo(sx + obs.width * 0.3, baseY - obs.height * 0.85);
        ctx.lineTo(sx + obs.width * 0.5, baseY - obs.height * 0.4);
        ctx.lineTo(sx + obs.width * 0.4, baseY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#888888';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.2, baseY - obs.height);
        ctx.lineTo(sx, baseY - obs.height * 0.6);
        ctx.lineTo(sx + obs.width * 0.3, baseY - obs.height * 0.85);
        ctx.closePath();
        ctx.fill();

        // --- TEXTURE: Cracks ---
        ctx.strokeStyle = 'rgba(50, 50, 50, 0.3)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.1, baseY - obs.height * 0.8);
        ctx.lineTo(sx + obs.width * 0.05, baseY - obs.height * 0.5);
        ctx.lineTo(sx + obs.width * 0.15, baseY - obs.height * 0.3);
        ctx.stroke();
        // --- TEXTURE: Lichen patches (green dots) ---
        ctx.fillStyle = 'rgba(80, 130, 60, 0.3)';
        ctx.beginPath();
        ctx.arc(sx - obs.width * 0.15, baseY - obs.height * 0.6, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx + obs.width * 0.2, baseY - obs.height * 0.5, 2, 0, Math.PI * 2);
        ctx.fill();
        // --- TEXTURE: Layered stone texture (horizontal lines) ---
        ctx.strokeStyle = 'rgba(90, 90, 90, 0.15)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.35, baseY - obs.height * 0.3);
        ctx.lineTo(sx + obs.width * 0.35, baseY - obs.height * 0.3);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.3, baseY - obs.height * 0.6);
        ctx.lineTo(sx + obs.width * 0.25, baseY - obs.height * 0.65);
        ctx.stroke();
        // --- TEXTURE: Bottom-right shadow ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.beginPath();
        ctx.moveTo(sx + obs.width * 0.5, baseY - obs.height * 0.4);
        ctx.lineTo(sx + obs.width * 0.4, baseY);
        ctx.lineTo(sx + obs.width * 0.35, baseY);
        ctx.lineTo(sx + obs.width * 0.45, baseY - obs.height * 0.4);
        ctx.closePath();
        ctx.fill();
        // --- TEXTURE: Ground contact shadow ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
        ctx.beginPath();
        ctx.ellipse(sx, baseY + 2, obs.width * 0.4, 3, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawHydrant(ctx, sx, baseY, obs) {
        this.drawGroundShadow(ctx, sx, baseY, 20, obs.height);

        // Base plate
        ctx.fillStyle = '#BB1111';
        ctx.fillRect(sx - 9, baseY - 5, 18, 5);

        // Main body (rounded)
        ctx.fillStyle = '#DD2222';
        ctx.beginPath();
        ctx.moveTo(sx - 6, baseY - 5);
        ctx.lineTo(sx - 6, baseY - obs.height + 6);
        ctx.arc(sx, baseY - obs.height + 6, 6, Math.PI, 0);
        ctx.lineTo(sx + 6, baseY - 5);
        ctx.closePath();
        ctx.fill();

        // Dome top
        ctx.fillStyle = '#EE3333';
        ctx.beginPath();
        ctx.arc(sx, baseY - obs.height + 6, 7, Math.PI, 0);
        ctx.fill();

        // Bonnet (top cap)
        ctx.fillStyle = '#CC2222';
        ctx.fillRect(sx - 4, baseY - obs.height - 1, 8, 4);

        // Side nozzles
        ctx.fillStyle = '#CC1111';
        ctx.fillRect(sx - 10, baseY - obs.height * 0.65, 5, 5);
        ctx.fillRect(sx + 5, baseY - obs.height * 0.65, 5, 5);
        // Nozzle caps
        ctx.fillStyle = '#AA0000';
        ctx.beginPath();
        ctx.arc(sx - 10, baseY - obs.height * 0.65 + 2.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx + 10, baseY - obs.height * 0.65 + 2.5, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Bolt band
        ctx.fillStyle = '#BB1111';
        ctx.fillRect(sx - 7, baseY - obs.height * 0.45, 14, 4);

        // Highlight reflection
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.beginPath();
        ctx.ellipse(sx - 2, baseY - obs.height * 0.5, 2, 8, -0.1, 0, Math.PI * 2);
        ctx.fill();

        // --- TEXTURE: Surface scratches ---
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(sx - 3, baseY - obs.height * 0.6);
        ctx.lineTo(sx + 2, baseY - obs.height * 0.35);
        ctx.stroke();
        // --- TEXTURE: Bolt details on band ---
        ctx.fillStyle = '#AA2222';
        ctx.beginPath();
        ctx.arc(sx - 5, baseY - obs.height * 0.44, 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx + 5, baseY - obs.height * 0.44, 1.2, 0, Math.PI * 2);
        ctx.fill();
        // --- TEXTURE: Paint chips ---
        ctx.fillStyle = 'rgba(180, 180, 180, 0.15)';
        ctx.fillRect(sx + 2, baseY - obs.height * 0.7, 2, 3);
    }

    drawDumpster(ctx, sx, baseY, obs) {
        this.drawGroundShadow(ctx, sx, baseY, obs.width, obs.height);
        ctx.fillStyle = '#336633';
        ctx.fillRect(sx - obs.width / 2, baseY - obs.height, obs.width, obs.height);
        ctx.fillStyle = '#224422';
        ctx.fillRect(sx - obs.width / 2, baseY - obs.height, obs.width, 4);
        ctx.fillStyle = '#444444';
        ctx.fillRect(sx - obs.width / 2 - 3, baseY - obs.height - 2, obs.width + 6, 4);

        // --- TEXTURE: Rust streaks ---
        ctx.fillStyle = 'rgba(139, 69, 19, 0.2)';
        ctx.fillRect(sx - obs.width * 0.2, baseY - obs.height * 0.6, 3, obs.height * 0.4);
        ctx.fillRect(sx + obs.width * 0.15, baseY - obs.height * 0.5, 2, obs.height * 0.3);
        // --- TEXTURE: Dent marks ---
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(sx + obs.width * 0.1, baseY - obs.height * 0.4, 4, 0.5, 2.5);
        ctx.stroke();
        // --- TEXTURE: Side handles ---
        ctx.fillStyle = '#555555';
        ctx.fillRect(sx - obs.width / 2 + 2, baseY - obs.height * 0.4, 3, 8);
        ctx.fillRect(sx + obs.width / 2 - 5, baseY - obs.height * 0.4, 3, 8);
        // --- TEXTURE: Lid highlight ---
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.fillRect(sx - obs.width / 2 + 2, baseY - obs.height - 1, obs.width - 4, 2);
        // --- TEXTURE: Surface noise ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.06)';
        for (let i = 0; i < 5; i++) {
            const dx = sx - obs.width * 0.3 + i * (obs.width * 0.15);
            const dy = baseY - obs.height * 0.3 + Math.sin(obs.x + i) * 5;
            ctx.fillRect(dx, dy, 1.5, 1.5);
        }
    }

    drawLog(ctx, sx, baseY, obs) {
        this.drawGroundShadow(ctx, sx, baseY, obs.width, obs.height);
        ctx.fillStyle = '#6B4226';
        ctx.beginPath();
        ctx.ellipse(sx, baseY - obs.height / 2, obs.width / 2, obs.height / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8B5E3C';
        ctx.beginPath();
        ctx.ellipse(sx - obs.width / 2, baseY - obs.height / 2, obs.height / 2, obs.height / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#5A3520';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(sx - obs.width / 2, baseY - obs.height / 2, obs.height * 0.25, 0, Math.PI * 2);
        ctx.stroke();

        // --- TEXTURE: Wood grain lines (along the bark) ---
        ctx.strokeStyle = 'rgba(90, 53, 32, 0.3)';
        ctx.lineWidth = 0.7;
        for (let i = 0; i < 4; i++) {
            const gy = baseY - obs.height / 2 - obs.height * 0.3 + i * (obs.height * 0.2);
            ctx.beginPath();
            ctx.moveTo(sx - obs.width * 0.35, gy);
            ctx.quadraticCurveTo(sx, gy + 2, sx + obs.width * 0.35, gy - 1);
            ctx.stroke();
        }
        // --- TEXTURE: Bark rough edges (notches along top/bottom) ---
        ctx.fillStyle = 'rgba(80, 45, 20, 0.3)';
        for (let i = 0; i < 5; i++) {
            const bx = sx - obs.width * 0.3 + i * (obs.width * 0.15);
            ctx.fillRect(bx, baseY - obs.height + 1, 2, 3);
        }
        // --- TEXTURE: Moss patches (green on top) ---
        ctx.fillStyle = 'rgba(60, 120, 40, 0.25)';
        ctx.beginPath();
        ctx.ellipse(sx + obs.width * 0.1, baseY - obs.height + 2, obs.width * 0.12, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(sx - obs.width * 0.15, baseY - obs.height + 3, obs.width * 0.08, 2, 0, 0, Math.PI * 2);
        ctx.fill();
        // --- TEXTURE: Additional tree ring on cross-section ---
        ctx.strokeStyle = 'rgba(90, 53, 32, 0.2)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.arc(sx - obs.width / 2, baseY - obs.height / 2, obs.height * 0.35, 0, Math.PI * 2);
        ctx.stroke();
        // --- TEXTURE: Cross-section center dot ---
        ctx.fillStyle = '#5A3520';
        ctx.beginPath();
        ctx.arc(sx - obs.width / 2, baseY - obs.height / 2, 1.5, 0, Math.PI * 2);
        ctx.fill();
    }

    drawStump(ctx, sx, baseY, obs) {
        ctx.fillStyle = '#6B4226';
        ctx.fillRect(sx - obs.width / 2, baseY - obs.height, obs.width, obs.height);
        ctx.fillStyle = '#8B5E3C';
        ctx.beginPath();
        ctx.ellipse(sx, baseY - obs.height, obs.width / 2 + 2, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#5A3520';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(sx, baseY - obs.height, obs.width * 0.2, 0, Math.PI * 2);
        ctx.stroke();

        // --- TEXTURE: Bark texture lines ---
        ctx.strokeStyle = 'rgba(80, 45, 20, 0.25)';
        ctx.lineWidth = 0.7;
        for (let i = 0; i < 3; i++) {
            const ly = baseY - obs.height * 0.2 - i * (obs.height * 0.25);
            ctx.beginPath();
            ctx.moveTo(sx - obs.width / 2 + 1, ly);
            ctx.lineTo(sx - obs.width / 2 + 1, ly - 6);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(sx + obs.width / 2 - 2, ly + 2);
            ctx.lineTo(sx + obs.width / 2 - 2, ly - 4);
            ctx.stroke();
        }
        // --- TEXTURE: Additional ring ---
        ctx.strokeStyle = 'rgba(90, 53, 32, 0.2)';
        ctx.beginPath();
        ctx.arc(sx, baseY - obs.height, obs.width * 0.35, 0, Math.PI * 2);
        ctx.stroke();
        // --- TEXTURE: Moss at base ---
        ctx.fillStyle = 'rgba(50, 100, 30, 0.2)';
        ctx.beginPath();
        ctx.ellipse(sx, baseY - 1, obs.width / 2 + 2, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        // --- TEXTURE: Ground contact shadow ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
        ctx.beginPath();
        ctx.ellipse(sx, baseY + 2, obs.width * 0.5, 3, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawUmbrella(ctx, sx, baseY, obs) {
        ctx.fillStyle = '#8B6914';
        ctx.fillRect(sx - 2, baseY - obs.height, 4, obs.height);
        ctx.fillStyle = '#FF4444';
        ctx.beginPath();
        ctx.arc(sx, baseY - obs.height, 18, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(sx, baseY - obs.height);
        ctx.lineTo(sx - 9, baseY - obs.height + 5);
        ctx.lineTo(sx + 9, baseY - obs.height + 5);
        ctx.closePath();
        ctx.fill();

        // --- TEXTURE: Umbrella rib lines ---
        ctx.strokeStyle = 'rgba(200, 40, 40, 0.3)';
        ctx.lineWidth = 0.7;
        for (let i = 0; i < 4; i++) {
            const angle = Math.PI + (i + 1) * (Math.PI / 5);
            ctx.beginPath();
            ctx.moveTo(sx, baseY - obs.height);
            ctx.lineTo(sx + Math.cos(angle) * 16, baseY - obs.height + Math.sin(angle) * -16);
            ctx.stroke();
        }
        // --- TEXTURE: Pole highlight ---
        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.fillRect(sx - 1, baseY - obs.height + 5, 1, obs.height - 8);
        // --- TEXTURE: Canopy highlight ---
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.beginPath();
        ctx.arc(sx - 5, baseY - obs.height - 2, 6, Math.PI, 0);
        ctx.fill();
        // --- TEXTURE: Ground contact shadow ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
        ctx.beginPath();
        ctx.ellipse(sx, baseY + 2, 10, 3, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawSandcastle(ctx, sx, baseY, obs) {
        ctx.fillStyle = '#D4A856';
        ctx.fillRect(sx - obs.width / 2, baseY - obs.height, obs.width, obs.height);
        ctx.fillStyle = '#C49846';
        ctx.fillRect(sx - obs.width * 0.2, baseY - obs.height * 1.3, obs.width * 0.4, obs.height * 0.3);
        // Battlements
        for (let i = 0; i < 4; i++) {
            const bx = sx - obs.width / 2 + i * (obs.width / 3);
            ctx.fillRect(bx, baseY - obs.height - 5, obs.width / 6, 5);
        }

        // --- TEXTURE: Sand texture speckles ---
        ctx.fillStyle = 'rgba(160, 120, 50, 0.3)';
        for (let i = 0; i < 6; i++) {
            const dx = sx - obs.width * 0.35 + i * (obs.width * 0.14);
            const dy = baseY - obs.height * 0.3 + Math.sin(obs.x + i * 1.3) * 4;
            ctx.fillRect(dx, dy, 1.5, 1.5);
        }
        // --- TEXTURE: Window/door opening ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
        ctx.fillRect(sx - 3, baseY - obs.height * 0.5, 6, 8);
        // --- TEXTURE: Wall cracks ---
        ctx.strokeStyle = 'rgba(160, 120, 50, 0.25)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(sx + obs.width * 0.15, baseY - obs.height * 0.7);
        ctx.lineTo(sx + obs.width * 0.2, baseY - obs.height * 0.4);
        ctx.stroke();
        // --- TEXTURE: Ground contact shadow ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.beginPath();
        ctx.ellipse(sx, baseY + 2, obs.width * 0.45, 3, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawIceRamp(ctx, sx, baseY, obs) {
        ctx.fillStyle = '#AADDFF';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2, baseY);
        ctx.lineTo(sx + obs.width / 2, baseY);
        ctx.lineTo(sx + obs.width / 2, baseY - obs.height);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2 + 5, baseY - 3);
        ctx.lineTo(sx + obs.width / 2 - 3, baseY - 3);
        ctx.lineTo(sx + obs.width / 2 - 3, baseY - obs.height + 5);
        ctx.closePath();
        ctx.fill();

        // --- TEXTURE: Crystalline facet lines ---
        ctx.strokeStyle = 'rgba(200, 230, 255, 0.4)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.1, baseY - obs.height * 0.2);
        ctx.lineTo(sx + obs.width * 0.2, baseY - obs.height * 0.6);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx + obs.width * 0.05, baseY - obs.height * 0.1);
        ctx.lineTo(sx + obs.width * 0.35, baseY - obs.height * 0.5);
        ctx.stroke();
        // --- TEXTURE: Light refraction highlights ---
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.beginPath();
        ctx.ellipse(sx + obs.width * 0.1, baseY - obs.height * 0.4, 3, 1.5, 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(sx + obs.width * 0.25, baseY - obs.height * 0.6, 2, 1, -0.3, 0, Math.PI * 2);
        ctx.fill();
        // --- TEXTURE: Small cracks ---
        ctx.strokeStyle = 'rgba(150, 200, 240, 0.3)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(sx + obs.width * 0.3, baseY - obs.height * 0.3);
        ctx.lineTo(sx + obs.width * 0.35, baseY - obs.height * 0.15);
        ctx.stroke();
        // --- TEXTURE: Ground contact shadow ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.beginPath();
        ctx.ellipse(sx, baseY + 2, obs.width * 0.4, 3, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawIceberg(ctx, sx, baseY, obs) {
        ctx.fillStyle = '#BBDDFF';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.5, baseY);
        ctx.lineTo(sx - obs.width * 0.3, baseY - obs.height);
        ctx.lineTo(sx + obs.width * 0.2, baseY - obs.height * 0.8);
        ctx.lineTo(sx + obs.width * 0.5, baseY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.3, baseY - obs.height);
        ctx.lineTo(sx - obs.width * 0.1, baseY - obs.height * 0.5);
        ctx.lineTo(sx + obs.width * 0.2, baseY - obs.height * 0.8);
        ctx.closePath();
        ctx.fill();

        // --- TEXTURE: Crystalline facet edges ---
        ctx.strokeStyle = 'rgba(180, 220, 255, 0.4)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.1, baseY - obs.height * 0.5);
        ctx.lineTo(sx + obs.width * 0.1, baseY - obs.height * 0.2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.3, baseY - obs.height);
        ctx.lineTo(sx - obs.width * 0.15, baseY - obs.height * 0.6);
        ctx.stroke();
        // --- TEXTURE: Refraction highlight spots ---
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.beginPath();
        ctx.ellipse(sx - obs.width * 0.15, baseY - obs.height * 0.7, 2, 3, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(sx + obs.width * 0.1, baseY - obs.height * 0.5, 1.5, 2, 0.2, 0, Math.PI * 2);
        ctx.fill();
        // --- TEXTURE: Surface cracks ---
        ctx.strokeStyle = 'rgba(150, 190, 230, 0.25)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(sx, baseY - obs.height * 0.4);
        ctx.lineTo(sx + obs.width * 0.15, baseY - obs.height * 0.2);
        ctx.lineTo(sx + obs.width * 0.25, baseY - obs.height * 0.1);
        ctx.stroke();
        // --- TEXTURE: Ground contact shadow ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.beginPath();
        ctx.ellipse(sx, baseY + 2, obs.width * 0.4, 3, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawSnowpile(ctx, sx, baseY, obs) {
        ctx.fillStyle = '#EEEEFF';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2, baseY);
        ctx.quadraticCurveTo(sx, baseY - obs.height * 1.3, sx + obs.width / 2, baseY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#DDDDEE';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2 + 5, baseY);
        ctx.quadraticCurveTo(sx + 3, baseY - obs.height, sx + obs.width / 2 - 5, baseY);
        ctx.closePath();
        ctx.fill();

        // --- TEXTURE: Sparkle highlights ---
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        for (let i = 0; i < 5; i++) {
            const sx2 = sx - obs.width * 0.3 + i * (obs.width * 0.15);
            const sy2 = baseY - obs.height * 0.3 - Math.sin(obs.x + i * 2.1) * obs.height * 0.3;
            ctx.fillRect(sx2, sy2, 1, 1);
        }
        // --- TEXTURE: Blue shadow at base ---
        ctx.fillStyle = 'rgba(160, 180, 220, 0.2)';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.35, baseY);
        ctx.quadraticCurveTo(sx, baseY - obs.height * 0.3, sx + obs.width * 0.35, baseY);
        ctx.closePath();
        ctx.fill();
        // --- TEXTURE: Ground contact shadow ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
        ctx.beginPath();
        ctx.ellipse(sx, baseY + 2, obs.width * 0.4, 3, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawSnowDrift(ctx, sx, baseY, obs) {
        // White/light-blue snow mound
        this.drawGroundShadow(ctx, sx, baseY, obs.width, obs.height);
        ctx.fillStyle = '#F0F4FF';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2, baseY);
        ctx.quadraticCurveTo(sx - obs.width * 0.15, baseY - obs.height * 1.4,
                             sx + obs.width * 0.1, baseY - obs.height);
        ctx.quadraticCurveTo(sx + obs.width * 0.3, baseY - obs.height * 1.2,
                             sx + obs.width / 2, baseY);
        ctx.closePath();
        ctx.fill();
        // Lighter highlight on top
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.3, baseY - obs.height * 0.3);
        ctx.quadraticCurveTo(sx, baseY - obs.height * 1.2, sx + obs.width * 0.3, baseY - obs.height * 0.3);
        ctx.closePath();
        ctx.fill();
        // Light blue shadow at base
        ctx.fillStyle = 'rgba(160, 200, 240, 0.3)';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2 + 5, baseY);
        ctx.quadraticCurveTo(sx, baseY - obs.height * 0.5, sx + obs.width / 2 - 5, baseY);
        ctx.closePath();
        ctx.fill();

        // --- TEXTURE: Sparkle glints ---
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        for (let i = 0; i < 5; i++) {
            const gx = sx - obs.width * 0.2 + i * (obs.width * 0.1);
            const gy = baseY - obs.height * 0.4 - Math.sin(obs.x + i * 1.7) * obs.height * 0.3;
            ctx.fillRect(gx, gy, 1, 1);
        }
        // --- TEXTURE: Wind-sculpted ridges ---
        ctx.strokeStyle = 'rgba(220, 230, 245, 0.3)';
        ctx.lineWidth = 0.5;
        for (let i = 0; i < 3; i++) {
            const ry = baseY - obs.height * 0.2 - i * (obs.height * 0.25);
            ctx.beginPath();
            ctx.moveTo(sx - obs.width * 0.25 + i * 5, ry);
            ctx.quadraticCurveTo(sx + i * 3, ry - 2, sx + obs.width * 0.25 - i * 5, ry + 1);
            ctx.stroke();
        }
    }

    drawIcePatch(ctx, sx, baseY, obs) {
        // Flat slippery ice patch on the road
        this.drawGroundShadow(ctx, sx, baseY, obs.width, obs.height);
        // Main ice surface
        ctx.fillStyle = 'rgba(180, 230, 255, 0.6)';
        ctx.beginPath();
        ctx.ellipse(sx, baseY - obs.height / 2, obs.width / 2, obs.height / 2 + 2, 0, 0, Math.PI * 2);
        ctx.fill();
        // Glossy highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.beginPath();
        ctx.ellipse(sx - obs.width * 0.1, baseY - obs.height * 0.6, obs.width * 0.25, obs.height * 0.3, -0.2, 0, Math.PI * 2);
        ctx.fill();
        // Edge frost
        ctx.strokeStyle = 'rgba(200, 240, 255, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(sx, baseY - obs.height / 2, obs.width / 2, obs.height / 2 + 2, 0, 0, Math.PI * 2);
        ctx.stroke();

        // --- TEXTURE: Frost crystal marks ---
        ctx.strokeStyle = 'rgba(220, 240, 255, 0.4)';
        ctx.lineWidth = 0.5;
        for (let i = 0; i < 4; i++) {
            const cx = sx - obs.width * 0.3 + i * (obs.width * 0.2);
            const cy = baseY - obs.height * 0.5;
            ctx.beginPath();
            ctx.moveTo(cx - 2, cy);
            ctx.lineTo(cx + 2, cy);
            ctx.moveTo(cx, cy - 1.5);
            ctx.lineTo(cx, cy + 1.5);
            ctx.stroke();
        }
        // --- TEXTURE: Small bubble spots in ice ---
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.beginPath();
        ctx.arc(sx + obs.width * 0.15, baseY - obs.height * 0.4, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx - obs.width * 0.2, baseY - obs.height * 0.55, 1, 0, Math.PI * 2);
        ctx.fill();
    }

    drawFrozenLog(ctx, sx, baseY, obs) {
        // Brown log with white frost
        this.drawGroundShadow(ctx, sx, baseY, obs.width, obs.height);
        // Log body
        ctx.fillStyle = '#5A3A1A';
        ctx.beginPath();
        ctx.ellipse(sx, baseY - obs.height / 2, obs.width / 2, obs.height / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        // Cross-section end
        ctx.fillStyle = '#7B5233';
        ctx.beginPath();
        ctx.ellipse(sx - obs.width / 2, baseY - obs.height / 2, obs.height / 2, obs.height / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        // Tree ring
        ctx.strokeStyle = '#4A2A0A';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(sx - obs.width / 2, baseY - obs.height / 2, obs.height * 0.25, 0, Math.PI * 2);
        ctx.stroke();
        // Frost/ice coating on top
        ctx.fillStyle = 'rgba(220, 240, 255, 0.5)';
        ctx.beginPath();
        ctx.ellipse(sx, baseY - obs.height * 0.8, obs.width * 0.4, obs.height * 0.2, 0, 0, Math.PI * 2);
        ctx.fill();
        // Snow dusting
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.beginPath();
        ctx.ellipse(sx + obs.width * 0.1, baseY - obs.height * 0.85, obs.width * 0.25, obs.height * 0.12, 0, 0, Math.PI * 2);
        ctx.fill();

        // --- TEXTURE: Ice crystal highlights on frost ---
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        for (let i = 0; i < 4; i++) {
            const ix = sx - obs.width * 0.2 + i * (obs.width * 0.15);
            ctx.fillRect(ix, baseY - obs.height * 0.82, 1, 1);
        }
        // --- TEXTURE: Bark grain under frost ---
        ctx.strokeStyle = 'rgba(70, 40, 15, 0.15)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.25, baseY - obs.height * 0.5);
        ctx.lineTo(sx + obs.width * 0.25, baseY - obs.height * 0.45);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.2, baseY - obs.height * 0.35);
        ctx.lineTo(sx + obs.width * 0.2, baseY - obs.height * 0.3);
        ctx.stroke();
    }

    drawTireStack(ctx, sx, baseY, obs) {
        this.drawGroundShadow(ctx, sx, baseY, obs.width, obs.height);
        const tireCount = Math.floor(obs.height / 12);
        for (let i = 0; i < tireCount; i++) {
            const ty = baseY - i * 12;
            // Tire body
            ctx.fillStyle = '#222222';
            ctx.beginPath();
            ctx.ellipse(sx, ty - 6, obs.width / 2, 7, 0, 0, Math.PI * 2);
            ctx.fill();
            // Tread ring
            ctx.strokeStyle = '#333333';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            // Inner rim hole
            ctx.fillStyle = '#111111';
            ctx.beginPath();
            ctx.ellipse(sx, ty - 6, obs.width * 0.25, 3, 0, 0, Math.PI * 2);
            ctx.fill();
            // Rim highlight
            ctx.strokeStyle = '#444444';
            ctx.lineWidth = 1;
            ctx.stroke();
        }

        // --- TEXTURE: Tread pattern marks ---
        ctx.strokeStyle = 'rgba(60, 60, 60, 0.3)';
        ctx.lineWidth = 0.5;
        for (let i = 0; i < Math.min(tireCount, 3); i++) {
            const ty = baseY - i * 12;
            for (let j = 0; j < 3; j++) {
                const angle = (j / 3) * Math.PI;
                const tx = sx + Math.cos(angle) * obs.width * 0.35;
                const tty = ty - 6 + Math.sin(angle) * 4;
                ctx.beginPath();
                ctx.moveTo(tx - 1.5, tty - 1);
                ctx.lineTo(tx + 1.5, tty + 1);
                ctx.stroke();
            }
        }
        // --- TEXTURE: Rubber wear marks ---
        ctx.fillStyle = 'rgba(50, 50, 50, 0.2)';
        ctx.fillRect(sx - obs.width * 0.3, baseY - 4, 3, 2);
    }

    drawLavaRock(ctx, sx, baseY, obs) {
        ctx.fillStyle = '#444444';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.4, baseY);
        ctx.lineTo(sx - obs.width * 0.5, baseY - obs.height * 0.6);
        ctx.lineTo(sx - obs.width * 0.1, baseY - obs.height);
        ctx.lineTo(sx + obs.width * 0.4, baseY - obs.height * 0.7);
        ctx.lineTo(sx + obs.width * 0.5, baseY);
        ctx.closePath();
        ctx.fill();
        // Lava glow cracks
        ctx.strokeStyle = '#FF4400';
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.2, baseY - obs.height * 0.3);
        ctx.lineTo(sx, baseY - obs.height * 0.6);
        ctx.lineTo(sx + obs.width * 0.2, baseY - obs.height * 0.4);
        ctx.stroke();
        ctx.globalAlpha = 1;

        // --- TEXTURE: Additional glowing cracks (orange/red lines) ---
        ctx.strokeStyle = '#FF6600';
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.4;
        ctx.beginPath();
        ctx.moveTo(sx + obs.width * 0.1, baseY - obs.height * 0.2);
        ctx.lineTo(sx + obs.width * 0.3, baseY - obs.height * 0.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.3, baseY - obs.height * 0.5);
        ctx.lineTo(sx - obs.width * 0.15, baseY - obs.height * 0.7);
        ctx.stroke();
        ctx.globalAlpha = 1;
        // --- TEXTURE: Ember spots (bright orange dots) ---
        ctx.fillStyle = '#FF8800';
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.arc(sx - obs.width * 0.05, baseY - obs.height * 0.45, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx + obs.width * 0.15, baseY - obs.height * 0.55, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        // --- TEXTURE: Heat shimmer (faint glow on top) ---
        ctx.fillStyle = 'rgba(255, 100, 0, 0.1)';
        ctx.beginPath();
        ctx.ellipse(sx, baseY - obs.height * 0.9, obs.width * 0.2, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        // --- TEXTURE: Dark surface pores ---
        ctx.fillStyle = 'rgba(30, 30, 30, 0.3)';
        for (let i = 0; i < 4; i++) {
            const px = sx - obs.width * 0.2 + i * (obs.width * 0.15);
            const py = baseY - obs.height * 0.3 - Math.sin(obs.x + i) * obs.height * 0.15;
            ctx.fillRect(px, py, 1.5, 1.5);
        }
        // --- TEXTURE: Ground contact shadow ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
        ctx.beginPath();
        ctx.ellipse(sx, baseY + 2, obs.width * 0.4, 3, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawAcUnit(ctx, sx, baseY, obs) {
        ctx.fillStyle = '#AABBCC';
        ctx.fillRect(sx - obs.width / 2, baseY - obs.height, obs.width, obs.height);
        ctx.fillStyle = '#8899AA';
        ctx.fillRect(sx - obs.width / 2 + 3, baseY - obs.height + 3, obs.width - 6, obs.height * 0.4);
        // Vent lines
        ctx.strokeStyle = '#667788';
        ctx.lineWidth = 1;
        for (let i = 0; i < 4; i++) {
            const vy = baseY - obs.height + 5 + i * 4;
            ctx.beginPath();
            ctx.moveTo(sx - obs.width / 2 + 5, vy);
            ctx.lineTo(sx + obs.width / 2 - 5, vy);
            ctx.stroke();
        }

        // --- TEXTURE: Metal panel screws ---
        ctx.fillStyle = '#778899';
        ctx.beginPath();
        ctx.arc(sx - obs.width / 2 + 5, baseY - obs.height + 5, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx + obs.width / 2 - 5, baseY - obs.height + 5, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx - obs.width / 2 + 5, baseY - 5, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx + obs.width / 2 - 5, baseY - 5, 1.5, 0, Math.PI * 2);
        ctx.fill();
        // --- TEXTURE: Rust streak ---
        ctx.fillStyle = 'rgba(139, 90, 43, 0.15)';
        ctx.fillRect(sx + obs.width * 0.2, baseY - obs.height * 0.6, 2, obs.height * 0.4);
        // --- TEXTURE: Top edge highlight ---
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.fillRect(sx - obs.width / 2 + 1, baseY - obs.height, obs.width - 2, 2);
        // --- TEXTURE: Brand label ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.fillRect(sx - 8, baseY - obs.height * 0.35, 16, 6);
        // --- TEXTURE: Ground contact shadow ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
        ctx.beginPath();
        ctx.ellipse(sx, baseY + 2, obs.width * 0.45, 3, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawVent(ctx, sx, baseY, obs) {
        ctx.fillStyle = '#888888';
        ctx.fillRect(sx - obs.width / 2, baseY - obs.height, obs.width, obs.height);
        ctx.fillStyle = '#666666';
        ctx.beginPath();
        ctx.arc(sx, baseY - obs.height, obs.width / 2 + 3, Math.PI, 0);
        ctx.fill();
        // Fan blades
        ctx.strokeStyle = '#555555';
        ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
            const a = (i / 4) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(sx, baseY - obs.height);
            ctx.lineTo(sx + Math.cos(a) * 6, baseY - obs.height + Math.sin(a) * 6);
            ctx.stroke();
        }

        // --- TEXTURE: Metal surface noise ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
        for (let i = 0; i < 4; i++) {
            const dx = sx - obs.width * 0.3 + i * (obs.width * 0.2);
            const dy = baseY - obs.height * 0.4 + Math.sin(obs.x + i) * 5;
            ctx.fillRect(dx, dy, 1.5, 1.5);
        }
        // --- TEXTURE: Right shadow ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.fillRect(sx + obs.width / 2 - 2, baseY - obs.height, 2, obs.height);
        // --- TEXTURE: Dome highlight ---
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.beginPath();
        ctx.arc(sx - 2, baseY - obs.height - 1, obs.width / 2, Math.PI, 0);
        ctx.fill();
        // --- TEXTURE: Ground contact shadow ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
        ctx.beginPath();
        ctx.ellipse(sx, baseY + 2, obs.width * 0.4, 3, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawSkylight(ctx, sx, baseY, obs) {
        ctx.fillStyle = 'rgba(150, 200, 255, 0.5)';
        ctx.fillRect(sx - obs.width / 2, baseY - obs.height, obs.width, obs.height);
        ctx.strokeStyle = '#999999';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx - obs.width / 2, baseY - obs.height, obs.width, obs.height);
        ctx.beginPath();
        ctx.moveTo(sx, baseY - obs.height);
        ctx.lineTo(sx, baseY);
        ctx.stroke();

        // --- TEXTURE: Glass reflection (diagonal line) ---
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.3, baseY - obs.height + 2);
        ctx.lineTo(sx - obs.width * 0.1, baseY - 2);
        ctx.stroke();
        // --- TEXTURE: Frame screws ---
        ctx.fillStyle = '#AAAAAA';
        ctx.beginPath();
        ctx.arc(sx - obs.width / 2 + 3, baseY - obs.height + 3, 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx + obs.width / 2 - 3, baseY - 3, 1.2, 0, Math.PI * 2);
        ctx.fill();
    }

    drawDirtHill(ctx, sx, baseY, obs) {
        // Large dirt mound (smooth hill shape)
        ctx.fillStyle = '#8B6B3D';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2, baseY);
        ctx.quadraticCurveTo(sx - obs.width * 0.2, baseY - obs.height * 1.1,
                             sx, baseY - obs.height);
        ctx.quadraticCurveTo(sx + obs.width * 0.2, baseY - obs.height * 1.1,
                             sx + obs.width / 2, baseY);
        ctx.closePath();
        ctx.fill();
        // Lighter top
        ctx.fillStyle = '#9B7B4D';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.3, baseY - obs.height * 0.3);
        ctx.quadraticCurveTo(sx, baseY - obs.height * 1.05,
                             sx + obs.width * 0.3, baseY - obs.height * 0.3);
        ctx.closePath();
        ctx.fill();
        // Grass patches on top
        ctx.fillStyle = '#5A7A3A';
        for (let i = 0; i < 5; i++) {
            const gx = sx + (Math.sin(obs.x + i * 1.7) * obs.width * 0.25);
            const gy = baseY - obs.height * (0.6 + Math.sin(obs.x + i * 2.3) * 0.2);
            ctx.fillRect(gx - 2, gy - 4, 2, 5);
            ctx.fillRect(gx + 1, gy - 6, 2, 6);
        }
        // Tire tracks
        ctx.strokeStyle = '#7A5B2D';
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.4;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.35, baseY - 2);
        ctx.quadraticCurveTo(sx, baseY - obs.height * 0.7, sx + obs.width * 0.35, baseY - 2);
        ctx.stroke();
        ctx.globalAlpha = 1;

        // --- TEXTURE: Dirt speckles ---
        ctx.fillStyle = 'rgba(100, 70, 30, 0.2)';
        for (let i = 0; i < 6; i++) {
            const dx = sx - obs.width * 0.3 + i * (obs.width * 0.12);
            const dy = baseY - obs.height * 0.2 - Math.sin(obs.x + i * 1.9) * obs.height * 0.15;
            ctx.fillRect(dx, dy, 1.5, 1.5);
        }
        // --- TEXTURE: Small pebbles ---
        ctx.fillStyle = 'rgba(120, 100, 70, 0.4)';
        ctx.beginPath();
        ctx.arc(sx - obs.width * 0.15, baseY - 4, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx + obs.width * 0.2, baseY - 3, 1.5, 0, Math.PI * 2);
        ctx.fill();
        // --- TEXTURE: Ground contact shadow ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.beginPath();
        ctx.ellipse(sx, baseY + 2, obs.width * 0.45, 3, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawMudPit(ctx, sx, baseY, obs) {
        // Brown mud puddle
        ctx.fillStyle = '#5A3A1A';
        ctx.beginPath();
        ctx.ellipse(sx, baseY - obs.height / 2, obs.width / 2, obs.height / 2 + 3, 0, 0, Math.PI * 2);
        ctx.fill();
        // Wet shine
        ctx.fillStyle = '#6A4A2A';
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.ellipse(sx + 5, baseY - obs.height * 0.6, obs.width * 0.25, 3, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        // Splatter edges
        ctx.fillStyle = '#4A2A0A';
        for (let i = 0; i < 4; i++) {
            const a = (i / 4) * Math.PI * 2 + obs.x * 0.1;
            ctx.beginPath();
            ctx.arc(sx + Math.cos(a) * obs.width * 0.4, baseY - obs.height / 2 + Math.sin(a) * 5, 3, 0, Math.PI * 2);
            ctx.fill();
        }

        // --- TEXTURE: Mud bubble spots ---
        ctx.fillStyle = 'rgba(80, 50, 15, 0.4)';
        ctx.beginPath();
        ctx.arc(sx - obs.width * 0.1, baseY - obs.height * 0.4, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx + obs.width * 0.15, baseY - obs.height * 0.5, 1.5, 0, Math.PI * 2);
        ctx.fill();
        // --- TEXTURE: Surface ripples ---
        ctx.strokeStyle = 'rgba(80, 50, 15, 0.2)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.arc(sx - obs.width * 0.1, baseY - obs.height * 0.4, 4, 0, Math.PI * 2);
        ctx.stroke();
    }

    drawDirtRamp(ctx, sx, baseY, obs) {
        // Packed dirt ramp
        ctx.fillStyle = '#9B7040';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2, baseY);
        ctx.lineTo(sx + obs.width / 2, baseY);
        ctx.lineTo(sx + obs.width / 2, baseY - obs.height);
        ctx.closePath();
        ctx.fill();
        // Texture stripes (compacted dirt layers)
        ctx.strokeStyle = '#8A6030';
        ctx.lineWidth = 1.5;
        for (let i = 1; i <= 3; i++) {
            const t = i / 4;
            const lx = sx - obs.width / 2 + obs.width * t;
            ctx.beginPath();
            ctx.moveTo(lx, baseY);
            ctx.lineTo(lx, baseY - obs.height * t + 2);
            ctx.stroke();
        }
        // Arrow
        ctx.fillStyle = '#CCAA77';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('\u25B2', sx + obs.width * 0.25, baseY - obs.height * 0.35);
        ctx.textAlign = 'left';

        // --- TEXTURE: Dirt grain dots ---
        ctx.fillStyle = 'rgba(100, 70, 30, 0.15)';
        for (let i = 0; i < 6; i++) {
            const t = (i + 1) / 7;
            const dx = sx - obs.width / 2 + obs.width * t;
            const dy = baseY - obs.height * t * 0.7 + Math.sin(obs.x + i * 2.5) * 3;
            ctx.fillRect(dx, dy, 1.5, 1.5);
        }
        // --- TEXTURE: Root/pebble marks ---
        ctx.strokeStyle = 'rgba(80, 55, 25, 0.2)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.1, baseY - 3);
        ctx.lineTo(sx + obs.width * 0.05, baseY - 5);
        ctx.stroke();
        // --- TEXTURE: Ground contact shadow ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.beginPath();
        ctx.ellipse(sx, baseY + 2, obs.width * 0.4, 3, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawBoulder(ctx, sx, baseY, obs) {
        this.drawGroundShadow(ctx, sx, baseY, obs.width, obs.height);
        // Large irregular rock
        ctx.fillStyle = '#6A6A5A';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.4, baseY);
        ctx.lineTo(sx - obs.width * 0.5, baseY - obs.height * 0.4);
        ctx.lineTo(sx - obs.width * 0.25, baseY - obs.height * 0.9);
        ctx.lineTo(sx + obs.width * 0.15, baseY - obs.height);
        ctx.lineTo(sx + obs.width * 0.45, baseY - obs.height * 0.6);
        ctx.lineTo(sx + obs.width * 0.5, baseY - obs.height * 0.2);
        ctx.lineTo(sx + obs.width * 0.35, baseY);
        ctx.closePath();
        ctx.fill();
        // Highlight face
        ctx.fillStyle = '#7A7A6A';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.25, baseY - obs.height * 0.9);
        ctx.lineTo(sx, baseY - obs.height * 0.5);
        ctx.lineTo(sx + obs.width * 0.15, baseY - obs.height);
        ctx.closePath();
        ctx.fill();
        // Moss patches
        ctx.fillStyle = '#4A6A3A';
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.arc(sx - obs.width * 0.1, baseY - obs.height * 0.7, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // --- TEXTURE: Cracks ---
        ctx.strokeStyle = 'rgba(50, 50, 40, 0.3)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.15, baseY - obs.height * 0.8);
        ctx.lineTo(sx, baseY - obs.height * 0.5);
        ctx.lineTo(sx + obs.width * 0.1, baseY - obs.height * 0.3);
        ctx.stroke();
        // --- TEXTURE: Additional lichen patches (green dots) ---
        ctx.fillStyle = 'rgba(70, 110, 50, 0.3)';
        ctx.beginPath();
        ctx.arc(sx + obs.width * 0.2, baseY - obs.height * 0.5, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx - obs.width * 0.25, baseY - obs.height * 0.4, 2, 0, Math.PI * 2);
        ctx.fill();
        // --- TEXTURE: Layered stone lines ---
        ctx.strokeStyle = 'rgba(80, 80, 70, 0.15)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.35, baseY - obs.height * 0.35);
        ctx.lineTo(sx + obs.width * 0.3, baseY - obs.height * 0.3);
        ctx.stroke();
        // --- TEXTURE: Surface noise dots ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
        for (let i = 0; i < 5; i++) {
            const px = sx - obs.width * 0.25 + i * (obs.width * 0.12);
            const py = baseY - obs.height * 0.25 - Math.sin(obs.x + i * 1.8) * obs.height * 0.2;
            ctx.fillRect(px, py, 1.5, 1.5);
        }
    }

    // ── Swamp obstacles ──

    drawMudLog(ctx, sx, baseY, obs) {
        this.drawGroundShadow(ctx, sx, baseY, obs.width, obs.height);
        // Brown rounded rectangle (horizontal log)
        const r = obs.height / 2;
        ctx.fillStyle = '#6B4226';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2 + r, baseY - obs.height);
        ctx.lineTo(sx + obs.width / 2 - r, baseY - obs.height);
        ctx.arc(sx + obs.width / 2 - r, baseY - r, r, -Math.PI / 2, Math.PI / 2);
        ctx.lineTo(sx - obs.width / 2 + r, baseY);
        ctx.arc(sx - obs.width / 2 + r, baseY - r, r, Math.PI / 2, -Math.PI / 2);
        ctx.closePath();
        ctx.fill();
        // Bark highlight stripe
        ctx.fillStyle = '#8B5E3C';
        ctx.fillRect(sx - obs.width / 2 + r, baseY - obs.height + 3, obs.width - r * 2, 4);
        // Bark texture lines
        ctx.strokeStyle = '#5A3520';
        ctx.lineWidth = 1;
        for (let i = 0; i < 3; i++) {
            const ly = baseY - obs.height * 0.3 - i * (obs.height * 0.2);
            ctx.beginPath();
            ctx.moveTo(sx - obs.width / 2 + r, ly);
            ctx.lineTo(sx + obs.width / 2 - r, ly);
            ctx.stroke();
        }

        // --- TEXTURE: Moss/algae patches ---
        ctx.fillStyle = 'rgba(40, 100, 30, 0.25)';
        ctx.beginPath();
        ctx.ellipse(sx + obs.width * 0.1, baseY - obs.height * 0.7, 4, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(sx - obs.width * 0.15, baseY - obs.height * 0.3, 3, 2, 0, 0, Math.PI * 2);
        ctx.fill();
        // --- TEXTURE: Bark knots ---
        ctx.fillStyle = 'rgba(60, 35, 15, 0.3)';
        ctx.beginPath();
        ctx.arc(sx + obs.width * 0.15, baseY - obs.height * 0.5, 2, 0, Math.PI * 2);
        ctx.fill();
        // --- TEXTURE: Mud splatter at base ---
        ctx.fillStyle = 'rgba(80, 60, 30, 0.2)';
        ctx.beginPath();
        ctx.ellipse(sx, baseY + 1, obs.width * 0.4, 2, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawLilyPad(ctx, sx, baseY, obs) {
        this.drawGroundShadow(ctx, sx, baseY, obs.width, obs.height);
        // Green ellipse pad
        ctx.fillStyle = '#228B22';
        ctx.beginPath();
        ctx.ellipse(sx, baseY - obs.height / 2, obs.width / 2, obs.height / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        // Lighter center vein
        ctx.strokeStyle = '#33AA33';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sx, baseY - obs.height);
        ctx.lineTo(sx, baseY);
        ctx.stroke();
        // Radial veins
        for (let i = 0; i < 4; i++) {
            const a = -Math.PI / 2 + (i - 1.5) * 0.6;
            ctx.beginPath();
            ctx.moveTo(sx, baseY - obs.height / 2);
            ctx.lineTo(sx + Math.cos(a) * obs.width * 0.4, baseY - obs.height / 2 + Math.sin(a) * obs.height * 0.4);
            ctx.stroke();
        }
        // Subtle highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.beginPath();
        ctx.ellipse(sx - 5, baseY - obs.height * 0.6, obs.width * 0.2, obs.height * 0.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // --- TEXTURE: Water droplets (surface dots) ---
        ctx.fillStyle = 'rgba(200, 230, 255, 0.3)';
        for (let i = 0; i < 4; i++) {
            const dx = sx - obs.width * 0.25 + i * (obs.width * 0.15);
            const dy = baseY - obs.height * 0.4 + Math.sin(obs.x + i * 2.1) * 3;
            ctx.beginPath();
            ctx.arc(dx, dy, 1, 0, Math.PI * 2);
            ctx.fill();
        }
        // --- TEXTURE: Leaf edge detail ---
        ctx.strokeStyle = 'rgba(20, 100, 20, 0.2)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.ellipse(sx, baseY - obs.height / 2, obs.width / 2 - 1, obs.height / 2 - 1, 0, 0, Math.PI * 2);
        ctx.stroke();
    }

    drawSwampStump(ctx, sx, baseY, obs) {
        this.drawGroundShadow(ctx, sx, baseY, obs.width, obs.height);
        // Brown tree stump body
        ctx.fillStyle = '#5A3A1A';
        ctx.fillRect(sx - obs.width / 2, baseY - obs.height, obs.width, obs.height);
        // Darker top section
        ctx.fillStyle = '#3A2A0A';
        ctx.fillRect(sx - obs.width / 2 - 2, baseY - obs.height, obs.width + 4, 8);
        // Tree ring on top
        ctx.strokeStyle = '#4A3010';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(sx, baseY - obs.height + 4, obs.width / 2 - 2, 3, 0, 0, Math.PI * 2);
        ctx.stroke();
        // Bark texture
        ctx.strokeStyle = '#4A2A0A';
        ctx.lineWidth = 1;
        for (let i = 0; i < 3; i++) {
            const ly = baseY - obs.height * 0.2 - i * (obs.height * 0.25);
            ctx.beginPath();
            ctx.moveTo(sx - obs.width / 2 + 2, ly);
            ctx.lineTo(sx - obs.width / 2 + 2, ly - 8);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(sx + obs.width / 2 - 3, ly + 3);
            ctx.lineTo(sx + obs.width / 2 - 3, ly - 5);
            ctx.stroke();
        }
        // Moss at base
        ctx.fillStyle = '#2A5A1A';
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.ellipse(sx, baseY - 2, obs.width / 2 + 3, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // --- TEXTURE: Fungus spots ---
        ctx.fillStyle = 'rgba(60, 40, 10, 0.3)';
        ctx.beginPath();
        ctx.arc(sx + obs.width * 0.2, baseY - obs.height * 0.5, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx - obs.width * 0.15, baseY - obs.height * 0.3, 1.5, 0, Math.PI * 2);
        ctx.fill();
        // --- TEXTURE: Waterline stain ---
        ctx.strokeStyle = 'rgba(40, 80, 30, 0.2)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2 + 1, baseY - obs.height * 0.15);
        ctx.lineTo(sx + obs.width / 2 - 1, baseY - obs.height * 0.15);
        ctx.stroke();
        // --- TEXTURE: Top ring detail ---
        ctx.strokeStyle = 'rgba(60, 40, 10, 0.15)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.ellipse(sx, baseY - obs.height + 4, obs.width / 2 - 5, 2, 0, 0, Math.PI * 2);
        ctx.stroke();
    }

    // ── Space obstacles ──

    drawAsteroid(ctx, sx, baseY, obs) {
        this.drawGroundShadow(ctx, sx, baseY, obs.width, obs.height);
        // Grey irregular circle
        ctx.fillStyle = '#777777';
        ctx.beginPath();
        ctx.arc(sx, baseY - obs.height / 2, obs.width / 2, 0, Math.PI * 2);
        ctx.fill();
        // Darker craters
        ctx.fillStyle = '#555555';
        ctx.beginPath();
        ctx.arc(sx - obs.width * 0.15, baseY - obs.height * 0.6, obs.width * 0.12, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx + obs.width * 0.2, baseY - obs.height * 0.35, obs.width * 0.1, 0, Math.PI * 2);
        ctx.fill();
        // Highlight
        ctx.fillStyle = '#999999';
        ctx.beginPath();
        ctx.arc(sx - obs.width * 0.1, baseY - obs.height * 0.75, obs.width * 0.08, 0, Math.PI * 2);
        ctx.fill();

        // --- TEXTURE: Additional crater dimples ---
        ctx.fillStyle = '#606060';
        ctx.beginPath();
        ctx.arc(sx + obs.width * 0.05, baseY - obs.height * 0.55, obs.width * 0.06, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx - obs.width * 0.25, baseY - obs.height * 0.4, obs.width * 0.05, 0, Math.PI * 2);
        ctx.fill();
        // --- TEXTURE: Metallic ore veins (bright streaks) ---
        ctx.strokeStyle = 'rgba(180, 170, 140, 0.4)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.2, baseY - obs.height * 0.3);
        ctx.lineTo(sx + obs.width * 0.1, baseY - obs.height * 0.55);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(160, 140, 100, 0.3)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(sx + obs.width * 0.1, baseY - obs.height * 0.7);
        ctx.lineTo(sx + obs.width * 0.25, baseY - obs.height * 0.45);
        ctx.stroke();
        // --- TEXTURE: Impact marks (radial lines from craters) ---
        ctx.strokeStyle = 'rgba(100, 100, 100, 0.2)';
        ctx.lineWidth = 0.5;
        for (let i = 0; i < 3; i++) {
            const angle = (i / 3) * Math.PI + 0.5;
            ctx.beginPath();
            ctx.moveTo(sx - obs.width * 0.15 + Math.cos(angle) * obs.width * 0.12, baseY - obs.height * 0.6 + Math.sin(angle) * obs.width * 0.12);
            ctx.lineTo(sx - obs.width * 0.15 + Math.cos(angle) * obs.width * 0.2, baseY - obs.height * 0.6 + Math.sin(angle) * obs.width * 0.2);
            ctx.stroke();
        }
        // --- TEXTURE: Surface pitting ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        for (let i = 0; i < 5; i++) {
            const px = sx - obs.width * 0.25 + i * (obs.width * 0.12);
            const py = baseY - obs.height * 0.3 - Math.sin(obs.x + i * 1.7) * obs.height * 0.2;
            ctx.fillRect(px, py, 1.5, 1.5);
        }
    }

    drawCrater(ctx, sx, baseY, obs) {
        this.drawGroundShadow(ctx, sx, baseY, obs.width, obs.height);
        // Dark bowl shape
        ctx.fillStyle = '#333333';
        ctx.beginPath();
        ctx.ellipse(sx, baseY - obs.height / 2, obs.width / 2, obs.height / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        // Inner bowl (lighter to show depth)
        ctx.fillStyle = '#444444';
        ctx.beginPath();
        ctx.ellipse(sx, baseY - obs.height / 2 + 2, obs.width / 2 - 8, obs.height / 2 - 3, 0, 0, Math.PI * 2);
        ctx.fill();
        // Rim highlight (top arc)
        ctx.strokeStyle = '#666666';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx, baseY - obs.height / 2, obs.width / 2, Math.PI + 0.3, -0.3);
        ctx.stroke();
        // Raised rim edges for ramp feel
        ctx.fillStyle = '#555555';
        ctx.beginPath();
        ctx.ellipse(sx - obs.width / 2 + 5, baseY - obs.height * 0.6, 5, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(sx + obs.width / 2 - 5, baseY - obs.height * 0.6, 5, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        // --- TEXTURE: Radial cracks from center ---
        ctx.strokeStyle = 'rgba(80, 80, 80, 0.3)';
        ctx.lineWidth = 0.5;
        for (let i = 0; i < 4; i++) {
            const angle = (i / 4) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(sx + Math.cos(angle) * 5, baseY - obs.height / 2 + Math.sin(angle) * 3);
            ctx.lineTo(sx + Math.cos(angle) * (obs.width * 0.35), baseY - obs.height / 2 + Math.sin(angle) * (obs.height * 0.3));
            ctx.stroke();
        }
        // --- TEXTURE: Dust/debris spots in bowl ---
        ctx.fillStyle = 'rgba(60, 60, 60, 0.3)';
        ctx.beginPath();
        ctx.arc(sx - 5, baseY - obs.height * 0.45, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx + 8, baseY - obs.height * 0.48, 1.5, 0, Math.PI * 2);
        ctx.fill();
    }

    drawSpaceDebris(ctx, sx, baseY, obs) {
        this.drawGroundShadow(ctx, sx, baseY, obs.width, obs.height);
        // Grey angular metal debris
        ctx.fillStyle = '#888888';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.4, baseY);
        ctx.lineTo(sx - obs.width * 0.5, baseY - obs.height * 0.6);
        ctx.lineTo(sx - obs.width * 0.2, baseY - obs.height);
        ctx.lineTo(sx + obs.width * 0.3, baseY - obs.height * 0.9);
        ctx.lineTo(sx + obs.width * 0.5, baseY - obs.height * 0.3);
        ctx.lineTo(sx + obs.width * 0.3, baseY);
        ctx.closePath();
        ctx.fill();
        // Darker panel line
        ctx.strokeStyle = '#555555';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.1, baseY - obs.height * 0.9);
        ctx.lineTo(sx + obs.width * 0.1, baseY - obs.height * 0.2);
        ctx.stroke();
        // Metallic highlight
        ctx.fillStyle = '#AAAAAA';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.2, baseY - obs.height);
        ctx.lineTo(sx, baseY - obs.height * 0.7);
        ctx.lineTo(sx + obs.width * 0.3, baseY - obs.height * 0.9);
        ctx.closePath();
        ctx.fill();
        // Rivet dots
        ctx.fillStyle = '#666666';
        ctx.beginPath();
        ctx.arc(sx - obs.width * 0.15, baseY - obs.height * 0.5, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx + obs.width * 0.2, baseY - obs.height * 0.6, 2, 0, Math.PI * 2);
        ctx.fill();

        // --- TEXTURE: Additional panel seam lines ---
        ctx.strokeStyle = 'rgba(70, 70, 70, 0.3)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.3, baseY - obs.height * 0.5);
        ctx.lineTo(sx + obs.width * 0.2, baseY - obs.height * 0.55);
        ctx.stroke();
        // --- TEXTURE: Scorch/burn marks ---
        ctx.fillStyle = 'rgba(60, 50, 40, 0.2)';
        ctx.beginPath();
        ctx.ellipse(sx + obs.width * 0.1, baseY - obs.height * 0.4, 3, 2, 0.5, 0, Math.PI * 2);
        ctx.fill();
        // --- TEXTURE: Wire/cable detail ---
        ctx.strokeStyle = 'rgba(100, 60, 30, 0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width * 0.35, baseY - obs.height * 0.3);
        ctx.quadraticCurveTo(sx - obs.width * 0.15, baseY - obs.height * 0.4, sx, baseY - obs.height * 0.3);
        ctx.stroke();
    }

    // ── Neon obstacles ──

    drawNeonRamp(ctx, sx, baseY, obs) {
        this.drawGroundShadow(ctx, sx, baseY, obs.width, obs.height);
        // Dark ramp body
        ctx.fillStyle = '#1A1A2E';
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2, baseY);
        ctx.lineTo(sx + obs.width / 2, baseY);
        ctx.lineTo(sx + obs.width / 2, baseY - obs.height);
        ctx.closePath();
        ctx.fill();
        // Neon edge glow (magenta)
        ctx.shadowColor = '#FF00FF';
        ctx.shadowBlur = 12;
        ctx.strokeStyle = '#FF00FF';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2, baseY);
        ctx.lineTo(sx + obs.width / 2, baseY - obs.height);
        ctx.stroke();
        // Neon edge glow (cyan) on bottom
        ctx.shadowColor = '#00FFFF';
        ctx.strokeStyle = '#00FFFF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx + obs.width / 2, baseY - obs.height);
        ctx.lineTo(sx + obs.width / 2, baseY);
        ctx.stroke();
        ctx.shadowBlur = 0;
        // Surface stripes (glowing)
        ctx.strokeStyle = 'rgba(255, 0, 255, 0.3)';
        ctx.lineWidth = 1;
        for (let i = 1; i <= 3; i++) {
            const t = i / 4;
            const lx = sx - obs.width / 2 + obs.width * t;
            ctx.beginPath();
            ctx.moveTo(lx, baseY);
            ctx.lineTo(lx, baseY - obs.height * t + 2);
            ctx.stroke();
        }

        // --- TEXTURE: Circuit board pattern (horizontal traces) ---
        ctx.strokeStyle = 'rgba(0, 255, 255, 0.2)';
        ctx.lineWidth = 0.5;
        for (let i = 0; i < 3; i++) {
            const t = (i + 1) / 4;
            const cy = baseY - obs.height * t * 0.7;
            const cx1 = sx - obs.width / 2 + obs.width * t * 0.3;
            const cx2 = sx - obs.width / 2 + obs.width * t * 0.7;
            ctx.beginPath();
            ctx.moveTo(cx1, cy);
            ctx.lineTo(cx2, cy);
            ctx.lineTo(cx2 + 3, cy - 3);
            ctx.stroke();
        }
        // --- TEXTURE: LED dot pattern ---
        ctx.fillStyle = 'rgba(255, 0, 255, 0.3)';
        for (let i = 0; i < 4; i++) {
            const t = (i + 1) / 5;
            const dx = sx - obs.width / 2 + obs.width * t;
            const dy = baseY - obs.height * t * 0.6;
            ctx.beginPath();
            ctx.arc(dx, dy, 1.5, 0, Math.PI * 2);
            ctx.fill();
        }
        // --- TEXTURE: Glow pulse ring (at base) ---
        ctx.strokeStyle = 'rgba(0, 255, 255, 0.15)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(sx + obs.width * 0.1, baseY - 2, obs.width * 0.35, 3, 0, 0, Math.PI * 2);
        ctx.stroke();
    }

    drawHologram(ctx, sx, baseY, obs) {
        this.drawGroundShadow(ctx, sx, baseY, obs.width, obs.height);
        // Semi-transparent cyan/magenta rectangle
        ctx.fillStyle = 'rgba(0, 255, 255, 0.25)';
        ctx.shadowColor = '#00FFFF';
        ctx.shadowBlur = 10;
        ctx.fillRect(sx - obs.width / 2, baseY - obs.height, obs.width, obs.height);
        ctx.shadowBlur = 0;
        // Border glow
        ctx.strokeStyle = 'rgba(255, 0, 255, 0.6)';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx - obs.width / 2, baseY - obs.height, obs.width, obs.height);
        // Scan lines
        ctx.strokeStyle = 'rgba(0, 255, 255, 0.3)';
        ctx.lineWidth = 1;
        for (let i = 0; i < obs.height; i += 4) {
            ctx.beginPath();
            ctx.moveTo(sx - obs.width / 2, baseY - obs.height + i);
            ctx.lineTo(sx + obs.width / 2, baseY - obs.height + i);
            ctx.stroke();
        }
        // Center glow dot
        ctx.fillStyle = 'rgba(255, 0, 255, 0.5)';
        ctx.beginPath();
        ctx.arc(sx, baseY - obs.height / 2, 5, 0, Math.PI * 2);
        ctx.fill();
        // Flickering inner highlight
        ctx.fillStyle = 'rgba(0, 255, 255, 0.15)';
        ctx.fillRect(sx - obs.width / 2 + 3, baseY - obs.height + 3, obs.width - 6, obs.height - 6);

        // --- TEXTURE: Digital noise (random dots) ---
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        for (let i = 0; i < 5; i++) {
            const dx = sx - obs.width / 2 + 4 + Math.sin(obs.x + i * 3.1) * (obs.width - 8) * 0.5 + (obs.width - 8) * 0.5;
            const dy = baseY - obs.height + 4 + Math.sin(obs.x + i * 2.7) * (obs.height - 8) * 0.5 + (obs.height - 8) * 0.5;
            ctx.fillRect(dx, dy, 1, 1);
        }
        // --- TEXTURE: Glitch lines ---
        ctx.fillStyle = 'rgba(255, 0, 255, 0.15)';
        ctx.fillRect(sx - obs.width / 2 + 2, baseY - obs.height * 0.4, obs.width - 4, 2);
        ctx.fillStyle = 'rgba(0, 255, 255, 0.12)';
        ctx.fillRect(sx - obs.width / 2 + 2, baseY - obs.height * 0.7, obs.width - 4, 1);
    }

    drawLaserFence(ctx, sx, baseY, obs) {
        this.drawGroundShadow(ctx, sx, baseY, obs.width, obs.height);
        // Support posts (dark metal)
        ctx.fillStyle = '#333333';
        ctx.fillRect(sx - obs.width / 2, baseY - obs.height, 5, obs.height);
        ctx.fillRect(sx + obs.width / 2 - 5, baseY - obs.height, 5, obs.height);
        // Post caps
        ctx.fillStyle = '#555555';
        ctx.fillRect(sx - obs.width / 2 - 1, baseY - obs.height - 3, 7, 5);
        ctx.fillRect(sx + obs.width / 2 - 6, baseY - obs.height - 3, 7, 5);
        // Red laser beams with glow
        ctx.shadowColor = '#FF0000';
        ctx.shadowBlur = 15;
        ctx.strokeStyle = '#FF0000';
        ctx.lineWidth = 3;
        const beamCount = Math.max(2, Math.floor(obs.height / 15));
        for (let i = 0; i < beamCount; i++) {
            const by = baseY - obs.height + 8 + i * ((obs.height - 12) / (beamCount - 1));
            ctx.beginPath();
            ctx.moveTo(sx - obs.width / 2 + 5, by);
            ctx.lineTo(sx + obs.width / 2 - 5, by);
            ctx.stroke();
        }
        ctx.shadowBlur = 0;
        // Lighter inner beams for glow effect
        ctx.strokeStyle = 'rgba(255, 100, 100, 0.6)';
        ctx.lineWidth = 1;
        for (let i = 0; i < beamCount; i++) {
            const by = baseY - obs.height + 8 + i * ((obs.height - 12) / (beamCount - 1));
            ctx.beginPath();
            ctx.moveTo(sx - obs.width / 2 + 5, by);
            ctx.lineTo(sx + obs.width / 2 - 5, by);
            ctx.stroke();
        }
        // Red indicator lights on posts
        ctx.fillStyle = '#FF0000';
        ctx.beginPath();
        ctx.arc(sx - obs.width / 2 + 2.5, baseY - obs.height + 2, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx + obs.width / 2 - 2.5, baseY - obs.height + 2, 2, 0, Math.PI * 2);
        ctx.fill();

        // --- TEXTURE: Post panel seam lines ---
        ctx.strokeStyle = 'rgba(80, 80, 80, 0.3)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(sx - obs.width / 2 + 2, baseY - obs.height * 0.5);
        ctx.lineTo(sx - obs.width / 2 + 4, baseY - obs.height * 0.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx + obs.width / 2 - 4, baseY - obs.height * 0.5);
        ctx.lineTo(sx + obs.width / 2 - 2, baseY - obs.height * 0.5);
        ctx.stroke();
        // --- TEXTURE: Post base bolts ---
        ctx.fillStyle = '#555555';
        ctx.beginPath();
        ctx.arc(sx - obs.width / 2 + 2.5, baseY - 3, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx + obs.width / 2 - 2.5, baseY - 3, 1.5, 0, Math.PI * 2);
        ctx.fill();
        // --- TEXTURE: Warning stripes on posts ---
        ctx.fillStyle = 'rgba(255, 200, 0, 0.15)';
        ctx.fillRect(sx - obs.width / 2, baseY - 8, 5, 4);
        ctx.fillRect(sx + obs.width / 2 - 5, baseY - 8, 5, 4);
    }

    drawLoop(ctx, sx, baseY, obs) {
        const radius = obs.width / 2;
        const cx = sx;
        const cy = baseY - radius;

        // Support struts (vertical lines from ground to loop base)
        ctx.strokeStyle = '#555555';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx - radius - 6, baseY);
        ctx.lineTo(cx - radius - 6, cy);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + radius + 6, baseY);
        ctx.lineTo(cx + radius + 6, cy);
        ctx.stroke();
        // Diagonal support struts
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - radius - 12, baseY);
        ctx.lineTo(cx - radius, cy - radius * 0.4);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + radius + 12, baseY);
        ctx.lineTo(cx + radius, cy - radius * 0.4);
        ctx.stroke();

        // Main loop track - thick circle with gradient
        const grad = ctx.createLinearGradient(cx, baseY, cx, baseY - obs.width);
        grad.addColorStop(0, '#22CC44');
        grad.addColorStop(0.5, '#2288FF');
        grad.addColorStop(1, '#4444FF');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();

        // Inner track edge
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, radius - 6, 0, Math.PI * 2);
        ctx.stroke();

        // Outer track edge
        ctx.beginPath();
        ctx.arc(cx, cy, radius + 6, 0, Math.PI * 2);
        ctx.stroke();

        // Checkered pattern on track surface
        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        const segments = 16;
        for (let i = 0; i < segments; i += 2) {
            const startAngle = (i / segments) * Math.PI * 2;
            const endAngle = ((i + 1) / segments) * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(cx, cy, radius + 5, startAngle, endAngle);
            ctx.arc(cx, cy, radius - 5, endAngle, startAngle, true);
            ctx.closePath();
            ctx.fill();
        }

        // Arrow markers showing direction (clockwise)
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        // Right side arrow (going up)
        ctx.save();
        ctx.translate(cx + radius, cy);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText('\u25B6', 0, 0);
        ctx.restore();
        // Top arrow (going left)
        ctx.save();
        ctx.translate(cx, cy - radius);
        ctx.rotate(Math.PI);
        ctx.fillText('\u25B6', 0, 0);
        ctx.restore();
        // Left side arrow (going down)
        ctx.save();
        ctx.translate(cx - radius, cy);
        ctx.rotate(Math.PI / 2);
        ctx.fillText('\u25B6', 0, 0);
        ctx.restore();

        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';

        // --- TEXTURE: Support strut bolts ---
        ctx.fillStyle = '#777777';
        ctx.beginPath();
        ctx.arc(cx - radius - 6, baseY - radius * 0.3, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx + radius + 6, baseY - radius * 0.3, 2, 0, Math.PI * 2);
        ctx.fill();
        // --- TEXTURE: Track surface grip dots ---
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius, 1.5, 0, Math.PI * 2);
            ctx.fill();
        }
        // --- TEXTURE: Ground contact shadow ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
        ctx.beginPath();
        ctx.ellipse(cx, baseY + 2, radius + 10, 4, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    drawHalfLoop(ctx, sx, baseY, obs) {
        const radius = obs.width / 2;
        const cx = sx;
        const cy = baseY;

        // Support struts
        ctx.strokeStyle = '#555555';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx - radius - 6, baseY);
        ctx.lineTo(cx - radius - 6, baseY - radius * 0.6);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + radius + 6, baseY);
        ctx.lineTo(cx + radius + 6, baseY - radius * 0.6);
        ctx.stroke();

        // Half-loop track (top half of circle, from PI to 0)
        const grad = ctx.createLinearGradient(cx, baseY, cx, baseY - radius);
        grad.addColorStop(0, '#FF8800');
        grad.addColorStop(0.5, '#FFAA22');
        grad.addColorStop(1, '#FFCC44');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, Math.PI, 0);
        ctx.stroke();

        // Inner track edge
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, radius - 6, Math.PI, 0);
        ctx.stroke();

        // Outer track edge
        ctx.beginPath();
        ctx.arc(cx, cy, radius + 6, Math.PI, 0);
        ctx.stroke();

        // Checkered pattern on track surface
        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        const segments = 8;
        for (let i = 0; i < segments; i += 2) {
            const startAngle = Math.PI + (i / segments) * Math.PI;
            const endAngle = Math.PI + ((i + 1) / segments) * Math.PI;
            ctx.beginPath();
            ctx.arc(cx, cy, radius + 5, startAngle, endAngle);
            ctx.arc(cx, cy, radius - 5, endAngle, startAngle, true);
            ctx.closePath();
            ctx.fill();
        }

        // Arrow markers showing direction
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        // Top arrow
        ctx.save();
        ctx.translate(cx, cy - radius);
        ctx.rotate(Math.PI);
        ctx.fillText('\u25B6', 0, 0);
        ctx.restore();

        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';

        // --- TEXTURE: Support strut bolts ---
        ctx.fillStyle = '#777777';
        ctx.beginPath();
        ctx.arc(cx - radius - 6, baseY - radius * 0.3, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx + radius + 6, baseY - radius * 0.3, 2, 0, Math.PI * 2);
        ctx.fill();
        // --- TEXTURE: Track surface grip dots ---
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        for (let i = 0; i < 5; i++) {
            const angle = Math.PI + (i / 5) * Math.PI;
            ctx.beginPath();
            ctx.arc(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius, 1.5, 0, Math.PI * 2);
            ctx.fill();
        }
        // --- TEXTURE: Ground contact shadow ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
        ctx.beginPath();
        ctx.ellipse(cx, baseY + 2, radius + 10, 4, 0, 0, Math.PI * 2);
        ctx.fill();
    }
}
