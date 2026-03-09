class Game {
    constructor(canvas, mapMode, bikeId, gunId, timeOfDay, customColor, styleOpts, difficulty, weather) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.canvas.width = CANVAS_WIDTH;
        this.canvas.height = CANVAS_HEIGHT;
        this.bikeId = bikeId || 'ninja400';
        this.gunId = gunId || null;
        this.timeOfDay = timeOfDay || 'day';
        this.styleOpts = styleOpts || {};

        // Detect if this is a car
        this.isCar = !!(CARS && CARS[this.bikeId]);
        if (this.isCar) {
            this.bikeConfig = Object.assign({}, CARS[this.bikeId]);
            this.mapMode = mapMode || 'freeride'; // cars can now drive all maps
        } else {
            this.bikeConfig = Object.assign({}, BIKES[this.bikeId]);
            this.mapMode = mapMode || 'street';
        }

        // Apply custom color
        if (customColor) {
            if (this.isCar) {
                this.bikeConfig.bodyColor = customColor;
                this.bikeConfig.accentColor = this._darken(customColor, 0.65);
            } else {
                this.bikeConfig.frameColor = customColor;
                this.bikeConfig.accentColor = this._darken(customColor, 0.7);
                this.bikeConfig.helmetColor = customColor;
            }
        }

        // Auto time cycling
        this.autoTime = (this.timeOfDay === 'auto');
        this.autoTimeCycle = ['day', 'sunset', 'night'];
        this.autoTimeIndex = 0;
        this.autoTimeTimer = 0;
        this.autoTimeInterval = 180; // 3 minutes per phase
        if (this.autoTime) {
            this.timeOfDay = 'day'; // start with day
        }

        // Weather
        this.weather = weather || 'clear';

        // Create vehicle (Car or Bike)
        if (this.isCar) {
            this.bike = new Car(this.bikeConfig, this.bikeId, this.styleOpts);
        } else {
            this.bike = new Bike(this.bikeConfig, this.gunId, this.mapMode, this.styleOpts);
        }
        this.camera = new Camera();
        this.background = new Background(this.mapMode);
        this.background.setTime(this.timeOfDay);
        this.obstacles = new ObstacleSystem(this.mapMode);
        this.trickSystem = new TrickSystem();
        this.hud = new HUD();
        this.particles = new ParticleSystem();
        this.input = new InputHandler();

        // Zombie / Cyborg mode systems
        this.zombieSystem = null;
        this.gunSystem = null;
        this.killCount = 0;
        this.difficulty = difficulty || 'regular';
        if (this.mapMode === 'zombie') {
            this.zombieSystem = new ZombieSystem(this.difficulty);
            this.gunSystem = new GunSystem(this.gunId || 'pistol');
        } else if (this.mapMode === 'cyborg') {
            this.zombieSystem = new CyborgSystem(this.difficulty);
            this.gunSystem = new GunSystem(this.gunId || 'pistol');
        }
        // Cars on combat maps get a roof turret (gun system)
        if (this.isCar && (this.mapMode === 'zombie' || this.mapMode === 'cyborg') && !this.gunSystem) {
            this.gunSystem = new GunSystem(this.gunId || 'pistol');
            if (this.mapMode === 'zombie' && !this.zombieSystem) {
                this.zombieSystem = new ZombieSystem(this.difficulty);
            } else if (this.mapMode === 'cyborg' && !this.zombieSystem) {
                this.zombieSystem = new CyborgSystem(this.difficulty);
            }
        }

        // Honk
        this.honkTimer = 0;

        this.score = 0;
        this.highScore = this.loadHighScore();
        this.state = 'playing'; // 'playing' | 'crashed'
        this.crashTimer = 0;
        this.lastTime = 0;
        this.speedLineTimer = 0;
        this.exhaustTimer = 0;
        this.brakeTimer = 0;
        this.distance = 0;
        this.startX = this.bike.x;
        this.lastAirHeight = 0;

        // Sound tracking state
        this.lastSpeedMilestone = 0;
        this.brakeSquealPlayed = false;
        this.healthLowPlayed = false;
        this.zombieGrowlTimer = 0;
        this.lastCountdownBeep = 0;
        this.lastZombieCount = 0;

        this.running = false;
    }

    start() {
        this.running = true;
        this.lastTime = performance.now();
        if (typeof sound !== 'undefined') {
            sound.resume();
            sound.startEngine(this.isCar);
            // Start weather ambience if weather is not clear
            if (this.weather && this.weather !== 'clear') {
                sound.playWeatherAmbience(this.weather);
            }
        }
        requestAnimationFrame((t) => this.loop(t));
    }

    loop(timestamp) {
        if (!this.running) return;

        const dt = Math.min((timestamp - this.lastTime) / 1000, 0.033);
        this.lastTime = timestamp;

        this.update(dt);
        this.render();

        requestAnimationFrame((t) => this.loop(t));
    }

    update(dt) {
        this.hud.update(dt);
        this.particles.update(dt);

        if (this.state === 'playing') {
            // Physics
            const wasOnGround = this.bike.onGround;
            const landingResult = updatePhysics(this.bike, this.input, dt);

            // Invulnerability timer
            if (this.bike.invulnTimer > 0) {
                this.bike.invulnTimer -= dt;
            }

            // Jump sound (was on ground, now airborne)
            if (wasOnGround && !this.bike.onGround && this.bike.vy > 0) {
                if (typeof sound !== 'undefined') sound.playJump();
            }

            // Tricks (skip for cars, but still spin wheels)
            if (!this.isCar) {
                this.trickSystem.update(this.bike, this.input, dt);
            } else {
                this.bike.wheelRotation += (this.bike.vx / WHEEL_RADIUS) * dt;
            }

            // Obstacles
            const obsResult = this.obstacles.update(this.bike, this.camera, dt);
            if (obsResult === 'hit') {
                this.triggerCrash();
            } else if (obsResult === 'ramp') {
                // Ramp launched the bike — dust + bonus + suspension extend
                const sx = this.camera.worldToScreenX(this.bike.x);
                this.particles.spawnDust(sx, GROUND_SCREEN_Y, null, this.camera);
                this.trickSystem.awardTrick('RAMP LAUNCH', POINTS.OBSTACLE_CLEAR);
                this.bike.suspFront = -4;
                this.bike.suspRear = -4;
                this.bike.suspVelFront = -15;
                this.bike.suspVelRear = -15;
                if (typeof sound !== 'undefined') sound.playRampLaunch();
            } else if (obsResult === 'cleared') {
                this.trickSystem.awardTrick('OBSTACLE CLEAR', POINTS.OBSTACLE_CLEAR);
                if (typeof sound !== 'undefined') sound.playObstacleWhoosh();
            }

            // Zombie mode
            if (this.zombieSystem && this.gunSystem) {
                const wasSwitched = this.gunSystem.switchedToPistol;
                this.gunSystem.update(this.bike, this.input, this.zombieSystem,
                    this.particles, this.camera, dt);

                // Detect ammo depletion → pistol switch (show message once)
                if (!wasSwitched && this.gunSystem.switchedToPistol) {
                    this.hud.showMessage('OUT OF AMMO - PISTOL', '#FF6644', 1.5);
                    if (typeof sound !== 'undefined') sound.playAmmoEmpty();
                }

                // Process kill events for scoring
                const typeTable = this.mapMode === 'cyborg' ? CYBORG_TYPES : ZOMBIE_TYPES;
                for (const kill of this.gunSystem.killEvents) {
                    const enemyType = typeTable[kill.type] || { points: 100, name: 'Enemy' };
                    let points = enemyType.points;
                    if (kill.headshot) points += POINTS.HEADSHOT_BONUS;
                    this.trickSystem.awardTrick(
                        kill.headshot ? `HEADSHOT ${enemyType.name}` : `${enemyType.name} KILL`,
                        points
                    );
                    // Track round kills
                    if (this.zombieSystem.onKill) this.zombieSystem.onKill();
                }

                const zombieResult = this.zombieSystem.update(this.bike, this.camera, dt);
                if (zombieResult === 'hit' && this.bike.invulnTimer <= 0) {
                    this.bike.health--;
                    this.camera.triggerShake(10);
                    if (typeof sound !== 'undefined') sound.playCrash();
                    if (this.bike.health <= 0) {
                        this.triggerCrash();
                    } else {
                        this.hud.showMessage(`HIT! ${this.bike.health}/${this.bike.maxHealth} HP`, '#FF6644', 1.0);
                        // Brief invulnerability
                        this.bike.invulnTimer = 1.5;
                    }
                } else if (zombieResult === 'cleared') {
                    const clearLabel = this.mapMode === 'cyborg' ? 'CYBORG CLEAR' : 'ZOMBIE CLEAR';
                    this.trickSystem.awardTrick(clearLabel, POINTS.ZOMBIE_CLEAR_BONUS);
                }

                this.killCount = this.zombieSystem.killCount;

                // Boss stomp → camera shake
                if (this.zombieSystem.lastStomp) {
                    this.zombieSystem.lastStomp = false;
                    this.camera.triggerShake(15);
                }
            }

            // Suspension physics (spring-damper model)
            this.updateSuspension(dt);

            // Track max air height for landing impact
            if (!this.bike.onGround && this.bike.worldY > this.lastAirHeight) {
                this.lastAirHeight = this.bike.worldY;
            }

            // Handle landing
            if (landingResult === 'clean') {
                const earned = this.trickSystem.onLanding('clean', this.bike);
                if (earned > 0) {
                    this.score += earned;
                    this.saveHighScore();
                    if (typeof sound !== 'undefined') sound.playTrick();
                }
                // Landing dust scaled to how high the bike was
                const sx = this.camera.worldToScreenX(this.bike.x);
                this.particles.spawnLandingImpact(sx, GROUND_SCREEN_Y, this.lastAirHeight, this.camera);
                if (typeof sound !== 'undefined') sound.playLanding();
                // Suspension compression on landing
                this.triggerSuspensionLanding(this.lastAirHeight);
                this.lastAirHeight = 0;
            } else if (landingResult === 'crash') {
                this.lastAirHeight = 0;
                this.triggerCrash();
            }

            // Car ability (Q key)
            if (this.isCar && this.input.wasPressed('KeyQ')) {
                this.bike.useAbility(this.particles, this.camera);
            }
            if (this.isCar && this.bike.updateAbility) {
                this.bike.updateAbility(dt);
            }

            // Distance tracking
            this.distance = this.bike.x - this.startX;

            // Engine sound
            if (typeof sound !== 'undefined') {
                const sPct = this.bikeConfig.maxSpeed === Infinity
                    ? Math.min(this.bike.vx / 2400, 1)
                    : this.bike.vx / this.bikeConfig.maxSpeed;
                sound.updateEngine(Math.max(0, sPct));

                // Wind sound — scales with speed
                const windPct = Math.min(Math.abs(this.bike.vx) / 1500, 1);
                if (windPct > 0.2) {
                    if (!sound.windPlaying) sound.playWindLoop(windPct);
                    else sound.updateWindLoop(windPct);
                } else {
                    if (sound.windPlaying) sound.stopWindLoop();
                }

                // Wheelie loop — tire screech while wheelie is active
                if (this.trickSystem.wheelieTimer > 0.3 && !this.isCar) {
                    if (!sound.wheeliePlaying) sound.playWheelieLoop();
                } else {
                    if (sound.wheeliePlaying) sound.stopWheelieLoop();
                }

                // Stoppie loop — brake screech during stoppie
                if (this.trickSystem.stoppieActive && !this.isCar) {
                    if (!sound.stoppiePlaying) sound.playStoppieLoop();
                } else {
                    if (sound.stoppiePlaying) sound.stopStoppieLoop();
                }


                // Health low warning (health === 1 in zombie/cyborg mode)
                if (this.zombieSystem && this.bike.health === 1 && !this.healthLowPlayed) {
                    sound.playHealthLow();
                    this.healthLowPlayed = true;
                } else if (!this.zombieSystem || this.bike.health !== 1) {
                    this.healthLowPlayed = false;
                }

                // Zombie growl when new enemies spawn nearby
                if (this.zombieSystem && this.zombieSystem.zombies) {
                    const currentCount = this.zombieSystem.zombies.length;
                    if (currentCount > this.lastZombieCount) {
                        this.zombieGrowlTimer -= dt;
                        if (this.zombieGrowlTimer <= 0 && Math.random() < 0.3) {
                            sound.playZombieGrowl();
                            this.zombieGrowlTimer = 3.0; // cooldown between growls
                        }
                    }
                    this.lastZombieCount = currentCount;
                }

                // Round transition countdown beeps
                if (this.zombieSystem && this.zombieSystem.roundTransition > 0) {
                    const beepNum = Math.ceil(this.zombieSystem.roundTransition);
                    if (beepNum !== this.lastCountdownBeep && beepNum >= 1) {
                        sound.playCountdown(beepNum);
                        this.lastCountdownBeep = beepNum;
                    }
                } else {
                    this.lastCountdownBeep = 0;
                }
            }

            // Exhaust flame when throttling at speed
            const speedPct = this.bikeConfig.maxSpeed === Infinity
                ? Math.min(this.bike.vx / 2400, 1)
                : this.bike.vx / this.bikeConfig.maxSpeed;
            if (this.input.isHeld('KeyD') && speedPct > 0.3) {
                this.exhaustTimer -= dt;
                if (this.exhaustTimer <= 0) {
                    const sx = this.camera.worldToScreenX(this.bike.x);
                    const sy = this.camera.worldToScreenY(this.bike.worldY);
                    if (this.isCar) {
                        // Car exhaust — lower and further back
                        this.particles.spawnExhaustFlame(sx - 50, GROUND_SCREEN_Y - 6, this.camera);
                    } else {
                        this.particles.spawnExhaustFlame(sx - 30, sy + 12, this.camera);
                    }
                    this.exhaustTimer = 0.03;
                }
            }

            // Set braking flag for visual effects (brake light glow)
            this.bike.braking = this.input.isHeld('KeyA') && this.bike.vx > 0;

            // Brake smoke when hard braking at speed
            if (this.input.isHeld('KeyA') && this.bike.vx > 200 && this.bike.onGround) {
                // Brake squeal sound (once per brake application, only at high speed)
                if (!this.brakeSquealPlayed && this.bike.vx > 400 && typeof sound !== 'undefined') {
                    sound.playBrakeSqueal();
                    this.brakeSquealPlayed = true;
                }
                this.brakeTimer -= dt;
                if (this.brakeTimer <= 0) {
                    const sx = this.camera.worldToScreenX(this.bike.x);
                    if (this.isCar) {
                        // Car brake smoke from rear tires
                        this.particles.spawnBrakeSmoke(sx - 35, GROUND_SCREEN_Y, this.camera);
                        this.particles.spawnBrakeSmoke(sx - 30, GROUND_SCREEN_Y, this.camera);
                    } else {
                        this.particles.spawnBrakeSmoke(sx - 20, GROUND_SCREEN_Y, this.camera);
                    }
                    this.brakeTimer = 0.04;
                }
            } else {
                // Reset brake squeal flag when not braking
                this.brakeSquealPlayed = false;
            }

            // Road dust behind rear wheel at moderate speed (bikes only)
            if (!this.isCar && this.bike.onGround && this.bike.vx > 300) {
                this.dustTimer = (this.dustTimer || 0) - dt;
                if (this.dustTimer <= 0) {
                    const sx = this.camera.worldToScreenX(this.bike.x);
                    this.particles.spawnRoadDust(sx - 25, GROUND_SCREEN_Y, this.bike.vx, this.camera);
                    this.dustTimer = 0.08;
                }
            }

            // Speed lines scale to vehicle's top speed (kick in at 40%)
            if (speedPct > 0.4) {
                this.speedLineTimer -= dt;
                if (this.speedLineTimer <= 0) {
                    const sx = this.camera.worldToScreenX(this.bike.x);
                    const sy = this.camera.worldToScreenY(this.bike.worldY);
                    if (this.isCar) {
                        // Car speed lines — wider spread at vehicle edges
                        this.particles.spawnSpeedLines(sx, sy - 5, this.camera);
                        this.particles.spawnSpeedLines(sx, sy + 15, this.camera);
                    } else {
                        this.particles.spawnSpeedLines(sx, sy, this.camera);
                    }
                    this.speedLineTimer = speedPct > 0.8 ? 0.02 : 0.05;
                }
            }

            // Dust behind wheels when driving on ground
            if (this.isCar && this.bike.onGround && this.bike.vx > 100) {
                this.exhaustTimer -= dt;
                if (this.exhaustTimer <= 0) {
                    const sx = this.camera.worldToScreenX(this.bike.x);
                    this.particles.spawnDust(sx - 40, GROUND_SCREEN_Y, 2, this.camera);
                    this.exhaustTimer = 0.06;
                }
            }

        } else if (this.state === 'crashed') {
            this.crashTimer -= dt;

            // Allow restart
            if (this.input.wasPressed('KeyR') || this.crashTimer <= 0) {
                this.restartFromCrash();
            }

            // Crash physics: bike tumbles and slides
            this.bike.angle += this.bike.angularVelocity * dt;
            this.bike.vx *= (1 - 2.5 * dt); // friction slows slide
            this.bike.x += this.bike.vx * dt;
            if (!this.bike.onGround) {
                this.bike.vy -= GRAVITY * dt;
                this.bike.worldY += this.bike.vy * dt;
                if (this.bike.worldY <= GROUND_Y) {
                    this.bike.worldY = GROUND_Y;
                    this.bike.onGround = true;
                    // Bounce sparks on ground impact
                    const sx = this.camera.worldToScreenX(this.bike.x);
                    this.particles.spawnCrashSparks(sx, GROUND_SCREEN_Y, this.camera);
                }
            }
        }

        // Honk
        if (this.input.wasPressed('KeyH') && this.state === 'playing') {
            this.honkTimer = 1.0;
            if (typeof sound !== 'undefined') sound.playHonk();
        }
        if (this.honkTimer > 0) this.honkTimer -= dt;

        // Zoom toggle
        if (this.input.wasPressed('KeyV')) {
            const name = this.camera.cycleZoom();
            this.hud.showMessage(name + ' VIEW', '#66CCFF', 1.0);
        }

        // Auto time cycling
        if (this.autoTime) {
            this.autoTimeTimer += dt;
            if (this.autoTimeTimer >= this.autoTimeInterval) {
                this.autoTimeTimer = 0;
                this.autoTimeIndex = (this.autoTimeIndex + 1) % this.autoTimeCycle.length;
                this.timeOfDay = this.autoTimeCycle[this.autoTimeIndex];
                this.background.setTime(this.timeOfDay);
                const labels = { day: 'DAYTIME', sunset: 'SUNSET', night: 'NIGHTTIME' };
                const colors = { day: '#FFD700', sunset: '#FF6633', night: '#6666CC' };
                this.hud.showMessage(labels[this.timeOfDay], colors[this.timeOfDay], 2.0);
            }
        }

        // Camera always follows
        this.camera.update(this.bike, dt);
    }

    render() {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // Apply zoom transform (world elements only)
            const bsx = this.camera.worldToScreenX(this.bike.x);
            ctx.save();
            this.camera.applyZoom(ctx, bsx, GROUND_SCREEN_Y);

            // Background
            this.background.draw(ctx, this.camera, performance.now() / 1000, this.weather);

            // Bike shadow on the road
            this.drawBikeShadow(ctx);

            // Obstacles (on the road)
            this.obstacles.draw(ctx, this.camera);

            // Zombies (on the road, behind the bike)
            if (this.zombieSystem) {
                this.zombieSystem.draw(ctx, this.camera);
            }

            // Headlight (night mode, before bike so it illuminates ahead)
            if (this.timeOfDay === 'night') {
                this.drawHeadlight(ctx);
            }

            // Bike (flash during invulnerability)
            if (this.bike.invulnTimer > 0 && Math.floor(this.bike.invulnTimer * 8) % 2 === 0) {
                ctx.globalAlpha = 0.4;
            }
            this.bike.draw(ctx, this.camera);
            ctx.globalAlpha = 1.0;

            // Bullets (in front of bike)
            if (this.gunSystem) {
                this.gunSystem.draw(ctx, this.camera);
            }

            // Honk popup (near bike)
            if (this.honkTimer > 0) {
                const hsx = this.camera.worldToScreenX(this.bike.x);
                const hsy = this.camera.worldToScreenY(this.bike.worldY + 40);
                ctx.save();
                ctx.globalAlpha = Math.min(1, this.honkTimer / 0.3);
                ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
                ctx.fillStyle = '#FFDD00';
                ctx.strokeStyle = '#000000';
                ctx.lineWidth = 3;
                ctx.textAlign = 'center';
                ctx.strokeText('HONK!', hsx, hsy);
                ctx.fillText('HONK!', hsx, hsy);
                ctx.textAlign = 'left';
                ctx.restore();
            }

            // Heat shimmer behind bike at speed
            this.drawHeatShimmer(ctx);

            // Particles
            this.particles.draw(ctx, this.camera);

            // Restore zoom — HUD draws at 1:1
            ctx.restore();

        // Speed vignette (screen-space, after zoom restore)
        this.drawSpeedVignette(ctx);

        // HUD
        this.hud.draw(ctx, this);
    }

    drawBikeShadow(ctx) {
        const sx = this.camera.worldToScreenX(this.bike.x);
        const shadowY = GROUND_SCREEN_Y + 2;
        const height = this.bike.worldY;
        const scale = Math.max(0.2, 1 - height / 350);
        const baseWidth = this.isCar ? 80 : 55;
        const width = baseWidth * scale;

        // Layered shadow for more realistic look
        ctx.save();

        // Outer soft shadow (ambient occlusion)
        ctx.globalAlpha = Math.max(0.02, 0.12 * scale);
        const outerGrad = ctx.createRadialGradient(sx, shadowY, 0, sx, shadowY, width * 1.3);
        outerGrad.addColorStop(0, 'rgba(0,0,0,0.5)');
        outerGrad.addColorStop(0.6, 'rgba(0,0,0,0.2)');
        outerGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = outerGrad;
        ctx.beginPath();
        ctx.ellipse(sx, shadowY, width * 1.3, 8 * scale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Core shadow (darker, sharper)
        ctx.globalAlpha = Math.max(0.04, 0.25 * scale);
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.ellipse(sx, shadowY, width * 0.8, 4 * scale, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    drawHeatShimmer(ctx) {
        if (!this.bike.onGround || this.bike.vx < 400) return;

        const sx = this.camera.worldToScreenX(this.bike.x);
        const intensity = Math.min(1, (this.bike.vx - 400) / 1000);
        const time = performance.now() * 0.003;

        ctx.save();
        ctx.globalAlpha = intensity * 0.06;

        // Shimmer lines behind the bike
        for (let i = 0; i < 5; i++) {
            const xOff = -40 - i * 20;
            const yWave = Math.sin(time + i * 1.5) * 3;
            ctx.strokeStyle = 'rgba(255, 200, 100, 0.3)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(sx + xOff, GROUND_SCREEN_Y - 30 + yWave);
            ctx.quadraticCurveTo(
                sx + xOff - 10, GROUND_SCREEN_Y - 15 - yWave,
                sx + xOff - 5, GROUND_SCREEN_Y - 5
            );
            ctx.stroke();
        }

        ctx.restore();
    }

    drawSpeedVignette(ctx) {
        const speedPct = this.bikeConfig.maxSpeed === Infinity
            ? Math.min(this.bike.vx / 2400, 1)
            : this.bike.vx / this.bikeConfig.maxSpeed;

        if (speedPct < 0.6) return;

        const intensity = (speedPct - 0.6) / 0.4;
        ctx.save();
        ctx.globalAlpha = intensity * 0.15;

        // Radial vignette that intensifies at high speed
        const grad = ctx.createRadialGradient(
            CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_WIDTH * 0.3,
            CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_WIDTH * 0.7
        );
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(0,0,0,1)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        ctx.restore();
    }

    drawHeadlight(ctx) {
        const sx = this.camera.worldToScreenX(this.bike.x + 30);
        const sy = this.camera.worldToScreenY(this.bike.worldY + 10);

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(-this.bike.angle);

        // Bright source point at headlight
        ctx.fillStyle = 'rgba(255, 255, 220, 0.6)';
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();

        // Main beam cone (wider and brighter)
        const grad = ctx.createRadialGradient(0, 0, 3, 0, 0, 350);
        grad.addColorStop(0, 'rgba(255, 255, 200, 0.3)');
        grad.addColorStop(0.3, 'rgba(255, 255, 180, 0.15)');
        grad.addColorStop(0.7, 'rgba(255, 255, 160, 0.05)');
        grad.addColorStop(1, 'rgba(255, 255, 150, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(350, -100);
        ctx.lineTo(350, 100);
        ctx.closePath();
        ctx.fill();

        // Inner bright core beam
        const grad2 = ctx.createRadialGradient(0, 0, 2, 0, 0, 250);
        grad2.addColorStop(0, 'rgba(255, 255, 230, 0.2)');
        grad2.addColorStop(1, 'rgba(255, 255, 200, 0)');
        ctx.fillStyle = grad2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(250, -40);
        ctx.lineTo(250, 40);
        ctx.closePath();
        ctx.fill();

        ctx.restore();

        // Ground illumination ellipse on the road ahead
        const groundX = this.camera.worldToScreenX(this.bike.x + 200);
        const groundY = GROUND_SCREEN_Y + 5;
        ctx.fillStyle = 'rgba(255, 255, 200, 0.08)';
        ctx.beginPath();
        ctx.ellipse(groundX, groundY, 120, 15, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    triggerCrash() {
        if (this.state === 'crashed') return;
        this.state = 'crashed';
        this.crashTimer = CRASH_RESTART_DELAY;
        const lostPoints = this.trickSystem.onCrash(this.bike);
        this.camera.triggerShake(25);
        if (typeof sound !== 'undefined') {
            sound.playCrash();
            // Stop all loop sounds on crash
            if (sound.windPlaying) sound.stopWindLoop();
            if (sound.wheeliePlaying) sound.stopWheelieLoop();
            if (sound.stoppiePlaying) sound.stopStoppieLoop();
        }

        // Give the bike a tumble spin and a small bounce
        this.bike.angularVelocity = (this.bike.angle > 0 ? 1 : -1) * (8 + Math.random() * 4);
        if (this.bike.onGround) {
            this.bike.vy = 200 + Math.random() * 150;
            this.bike.worldY = 1;
            this.bike.onGround = false;
        }

        const sx = this.camera.worldToScreenX(this.bike.x);
        this.particles.spawnCrashSparks(sx, GROUND_SCREEN_Y, this.camera);

        this.hud.showMessage('CRASH!', '#FF3333', CRASH_RESTART_DELAY);
        if (lostPoints > 0) {
            this.hud.showMessage(`-${lostPoints} pts lost`, '#FF8888', CRASH_RESTART_DELAY);
        }
    }

    restartFromCrash() {
        this.state = 'playing';
        this.crashTimer = 0;
        this.bike.reset();
        this.bike.health = this.bike.maxHealth;
        this.bike.invulnTimer = 0;
        this.trickSystem.reset();
        this.obstacles.reset(this.bike.x);
        if (this.zombieSystem) this.zombieSystem.reset(this.bike.x);
        if (this.gunSystem) this.gunSystem.reset();
        this.hud.messages = [];
    }

    getHighScoreKey() {
        let key = `charlesBike_${this.bikeId}_${this.mapMode}`;
        if (this.gunId) key += `_${this.gunId}`;
        return key;
    }

    loadHighScore() {
        return parseInt(localStorage.getItem(this.getHighScoreKey()) || '0');
    }

    saveHighScore() {
        if (this.score > this.highScore) {
            const wasNew = this.highScore > 0;
            this.highScore = this.score;
            localStorage.setItem(this.getHighScoreKey(), this.score.toString());
            if (wasNew) {
                this.hud.showMessage('NEW BEST!', '#FFD700', 1.5);
            }
        }
    }

    updateSuspension(dt) {
        const bike = this.bike;

        // --- Separate front and rear spring/damping parameters ---
        // Front: softer spring for comfort and steering feel
        const frontStiffness = 420;
        const frontCompDamping = 22;       // compression damping
        const frontReboundDamping = 38;    // rebound damping (higher to prevent pogo)
        const frontHSCDamping = 60;        // high-speed compression damping
        const frontHSCThreshold = 80;      // velocity threshold for HSC
        const frontPreload = 1.8;          // static sag / preload
        const frontMaxCompress = 10;
        const frontProgressiveRate = 1.4;
        const frontAntiDive = 0.35;        // anti-dive geometry factor (0-1)

        // Rear: stiffer spring for drive traction and stability
        const rearStiffness = 580;
        const rearCompDamping = 28;
        const rearReboundDamping = 42;
        const rearHSCDamping = 70;
        const rearHSCThreshold = 90;
        const rearPreload = 2.0;
        const rearMaxCompress = 10;
        const rearProgressiveRate = 1.8;
        const rearAntiSquat = 0.40;        // anti-squat geometry factor (0-1)

        // Cross-coupling factor: how much one end affects the other through the chassis
        const crossCoupling = 0.08;

        // Bottoming resistance: exponential stiffness near max travel
        const bottomingStart = 0.75;       // fraction of max travel where bottoming begins
        const bottomingStiffness = 2000;

        // --- Progressive spring force with bottoming resistance ---
        const calcForce = (disp, vel, stiffness, compDamp, rebDamp, hscDamp, hscThresh, preload, maxComp, progRate) => {
            const d = disp - preload;

            // Progressive spring: gets stiffer as compression increases
            let spring = -stiffness * d * (1 + Math.abs(d) / maxComp * progRate);

            // Bottoming resistance: exponential near max compression
            const bottomThresh = maxComp * bottomingStart;
            if (disp > bottomThresh) {
                const overTravel = (disp - bottomThresh) / (maxComp - bottomThresh);
                spring -= bottomingStiffness * Math.pow(overTravel, 3);
            }

            // Damping: compression vs rebound, with high-speed compression blowoff
            let damp;
            if (vel > 0) {
                // Compression stroke (positive vel = compressing)
                if (vel > hscThresh) {
                    // High-speed compression: reduced damping to prevent harsh spikes
                    damp = -(compDamp * hscThresh + hscDamp * (vel - hscThresh) * 0.4);
                } else {
                    damp = -compDamp * vel;
                }
            } else {
                // Rebound stroke: higher damping to control extension
                damp = -rebDamp * vel;
            }

            return spring + damp;
        };

        // --- Front suspension physics ---
        const fF = calcForce(
            bike.suspFront, bike.suspVelFront,
            frontStiffness, frontCompDamping, frontReboundDamping,
            frontHSCDamping, frontHSCThreshold,
            frontPreload, frontMaxCompress, frontProgressiveRate
        );
        bike.suspVelFront += fF * dt;
        bike.suspFront += bike.suspVelFront * dt;
        bike.suspFront = Math.max(-frontMaxCompress, Math.min(frontMaxCompress, bike.suspFront));

        // --- Rear suspension physics ---
        const fR = calcForce(
            bike.suspRear, bike.suspVelRear,
            rearStiffness, rearCompDamping, rearReboundDamping,
            rearHSCDamping, rearHSCThreshold,
            rearPreload, rearMaxCompress, rearProgressiveRate
        );
        bike.suspVelRear += fR * dt;
        bike.suspRear += bike.suspVelRear * dt;
        bike.suspRear = Math.max(-rearMaxCompress, Math.min(rearMaxCompress, bike.suspRear));

        // --- Cross-coupling: front and rear affect each other through chassis ---
        const frontInfluence = bike.suspVelFront * crossCoupling;
        const rearInfluence = bike.suspVelRear * crossCoupling;
        bike.suspVelRear += frontInfluence * dt * 60;
        bike.suspVelFront += rearInfluence * dt * 60;

        // --- Acceleration squat with anti-squat geometry (force-based) ---
        if (this.input.isHeld('KeyD') && bike.onGround) {
            const squatForce = 80;
            bike.suspVelRear += squatForce * (1 - rearAntiSquat) * dt;
            bike.suspVelFront -= 20 * dt;
        }

        // --- Braking dive with anti-dive geometry (force-based) ---
        if (this.input.isHeld('KeyA') && bike.vx > 100 && bike.onGround) {
            const diveForce = 90;
            bike.suspVelFront += diveForce * (1 - frontAntiDive) * dt;
            bike.suspVelRear -= 20 * dt;
        }

        // --- Wheelie suspension behavior (force-based) ---
        if (bike.onGround && bike.angle > 0.1) {
            bike.suspVelRear += 50 * dt;
            bike.suspVelFront -= 30 * dt;
        }

        // --- Stoppie suspension behavior (force-based) ---
        if (bike.onGround && bike.angle < -0.05) {
            bike.suspVelFront += 60 * dt;
            bike.suspVelRear -= 35 * dt;
        }

        // --- Speed-sensitive road vibration (force-based, through damper) ---
        if (bike.onGround && bike.vx > 150) {
            const speedFactor = Math.min(bike.vx / 1500, 1.0);
            // Low-frequency heave
            const heave = Math.sin(Date.now() * 0.003 + bike.vx * 0.01) * 8 * speedFactor;
            // High-frequency chatter (reduced magnitude, through velocity)
            const chatterFront = (Math.random() - 0.5) * 12 * speedFactor;
            const chatterRear = (Math.random() - 0.5) * 10 * speedFactor;
            // Mid-frequency pitch oscillation
            const pitch = Math.sin(Date.now() * 0.008) * 5 * speedFactor;

            bike.suspVelFront += (heave + chatterFront + pitch) * dt;
            bike.suspVelRear += (heave + chatterRear - pitch) * dt;
        }
    }

    triggerSuspensionLanding(fallHeight) {
        const bike = this.bike;

        // Scale compression with fall height, but use separate front/rear characteristics
        const normalizedFall = Math.min(1.0, fallHeight / 300);
        const impactSeverity = normalizedFall * normalizedFall;  // quadratic for more dramatic big hits

        // Front: compresses slightly less (weight distribution ~45/55)
        const frontCompress = Math.min(10, impactSeverity * 8.5);
        // Rear: compresses slightly more (carries more weight on landing)
        const rearCompress = Math.min(10, impactSeverity * 9.5);

        // Set initial compression position — the impact has already happened
        bike.suspFront = frontCompress;
        bike.suspRear = rearCompress;

        // Velocity near zero after impact — the spring-damper handles the rebound naturally
        // Small positive velocity gives a brief continued compression feel before rebound
        bike.suspVelFront = frontCompress * 1.5;
        bike.suspVelRear = rearCompress * 1.5;

        // Very big landings: front hits first, rear follows
        if (fallHeight > 150) {
            bike.suspFront *= 1.1;
            bike.suspRear *= 0.85;
            // Rear catches up on next frame via cross-coupling
        }
    }

    _darken(hex, factor) {
        hex = hex.replace('#', '');
        const r = Math.max(0, Math.round(parseInt(hex.substring(0, 2), 16) * factor));
        const g = Math.max(0, Math.round(parseInt(hex.substring(2, 4), 16) * factor));
        const b = Math.max(0, Math.round(parseInt(hex.substring(4, 6), 16) * factor));
        return '#' + r.toString(16).padStart(2, '0') + g.toString(16).padStart(2, '0') + b.toString(16).padStart(2, '0');
    }
}
