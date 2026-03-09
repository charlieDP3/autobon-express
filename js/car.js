class Car {
    constructor(config, carType, styleOpts) {
        this.config = config || CARS.sedan;
        this.carType = carType || 'sedan';
        this.styleOpts = styleOpts || {};
        this.gunId = null;
        this.mapMode = 'freeride';
        this.x = 100;
        this.worldY = GROUND_Y;
        this.vx = 0;
        this.vy = 0;
        this.angle = 0;
        this.angularVelocity = 0;
        this.onGround = true;
        this.wheelRotation = 0;
        this.barspinAngle = 0;
        this.canJump = true;
        this.canTrick = false;
        this.isCar = true;
        this.maxHealth = config.health || 5;
        this.health = this.maxHealth;
        this.invulnTimer = 0;

        // Ability state
        this.abilityActive = false;
        this.abilityTimer = 0;
        this.abilityCooldown = 0;
        this.nitroBoost = false;
        this.sirenOn = false;
        this.sirenPhase = 0;
        this.topDown = true;
        // Suspension
        this.suspFront = 0;
        this.suspRear = 0;
        this.suspVelFront = 0;
        this.suspVelRear = 0;
    }

    reset() {
        this.worldY = GROUND_Y;
        this.vy = 0;
        this.vx = 0;
        this.angle = 0;
        this.angularVelocity = 0;
        this.onGround = true;
        this.abilityActive = false;
        this.abilityTimer = 0;
        this.abilityCooldown = 0;
        this.nitroBoost = false;
        this.suspFront = 0;
        this.suspRear = 0;
        this.suspVelFront = 0;
        this.suspVelRear = 0;
        this.health = this.maxHealth;
        this.invulnTimer = 0;
    }

    // Called from game.js when Q is pressed
    useAbility(particles, camera) {
        if (this.abilityCooldown > 0) return;
        const ability = this.config.ability;

        switch (ability) {
            case 'horn':
                this.abilityActive = true;
                this.abilityTimer = 0.3;
                this.abilityCooldown = 0.5;
                if (typeof sound !== 'undefined') sound.playHonk();
                break;
            case 'airhorn':
                this.abilityActive = true;
                this.abilityTimer = 0.6;
                this.abilityCooldown = 1.0;
                if (typeof sound !== 'undefined') {
                    sound.resume();
                    // Deep air horn
                    const t = sound.ctx.currentTime;
                    const o1 = sound.ctx.createOscillator();
                    const g1 = sound.ctx.createGain();
                    o1.type = 'sawtooth'; o1.frequency.value = 180;
                    g1.gain.setValueAtTime(0.2, t);
                    g1.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
                    o1.connect(g1); g1.connect(sound.masterGain);
                    o1.start(t); o1.stop(t + 0.5);
                    const o2 = sound.ctx.createOscillator();
                    const g2 = sound.ctx.createGain();
                    o2.type = 'sawtooth'; o2.frequency.value = 220;
                    g2.gain.setValueAtTime(0.15, t);
                    g2.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
                    o2.connect(g2); g2.connect(sound.masterGain);
                    o2.start(t); o2.stop(t + 0.5);
                }
                break;
            case 'nitro':
                this.nitroBoost = true;
                this.abilityActive = true;
                this.abilityTimer = 1.5;
                this.abilityCooldown = 5.0;
                if (typeof sound !== 'undefined') {
                    sound.resume();
                    const t = sound.ctx.currentTime;
                    const o = sound.ctx.createOscillator();
                    const g = sound.ctx.createGain();
                    o.type = 'sawtooth';
                    o.frequency.setValueAtTime(300, t);
                    o.frequency.exponentialRampToValueAtTime(1200, t + 0.3);
                    g.gain.setValueAtTime(0.15, t);
                    g.gain.exponentialRampToValueAtTime(0.001, t + 1.0);
                    o.connect(g); g.connect(sound.masterGain);
                    o.start(t); o.stop(t + 1.0);
                }
                break;
            case 'burnout':
                this.abilityActive = true;
                this.abilityTimer = 1.0;
                this.abilityCooldown = 2.0;
                if (typeof sound !== 'undefined') {
                    sound.resume();
                    const t = sound.ctx.currentTime;
                    // tire screech noise
                    const bufLen = sound.ctx.sampleRate * 0.8;
                    const buf = sound.ctx.createBuffer(1, bufLen, sound.ctx.sampleRate);
                    const d = buf.getChannelData(0);
                    for (let i = 0; i < bufLen; i++) d[i] = (Math.random() * 2 - 1);
                    const src = sound.ctx.createBufferSource();
                    src.buffer = buf;
                    const f = sound.ctx.createBiquadFilter();
                    f.type = 'bandpass'; f.frequency.value = 2000; f.Q.value = 5;
                    const g = sound.ctx.createGain();
                    g.gain.setValueAtTime(0.15, t);
                    g.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
                    src.connect(f); f.connect(g); g.connect(sound.masterGain);
                    src.start(t);
                }
                break;
            case 'hop':
                if (this.onGround) {
                    this.worldY = 1;
                    this.vy = 400;
                    this.onGround = false;
                    this.abilityCooldown = 1.0;
                    if (typeof sound !== 'undefined') sound.playJump();
                }
                break;
            case 'siren':
                this.sirenOn = !this.sirenOn;
                this.abilityCooldown = 0.5;
                if (this.sirenOn && typeof sound !== 'undefined') {
                    sound.resume();
                    const t = sound.ctx.currentTime;
                    const o = sound.ctx.createOscillator();
                    const g = sound.ctx.createGain();
                    o.type = 'sine';
                    o.frequency.setValueAtTime(600, t);
                    o.frequency.linearRampToValueAtTime(1200, t + 0.4);
                    o.frequency.linearRampToValueAtTime(600, t + 0.8);
                    g.gain.setValueAtTime(0.12, t);
                    g.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
                    o.connect(g); g.connect(sound.masterGain);
                    o.start(t); o.stop(t + 0.8);
                }
                break;
            case 'jingle':
                this.abilityActive = true;
                this.abilityTimer = 2.0;
                this.abilityCooldown = 3.0;
                if (typeof sound !== 'undefined') {
                    sound.resume();
                    const t = sound.ctx.currentTime;
                    const notes = [523, 587, 659, 698, 784, 698, 659, 587];
                    notes.forEach((freq, i) => {
                        const o = sound.ctx.createOscillator();
                        const g = sound.ctx.createGain();
                        o.type = 'triangle';
                        o.frequency.value = freq;
                        g.gain.setValueAtTime(0.1, t + i * 0.2);
                        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.2 + 0.18);
                        o.connect(g); g.connect(sound.masterGain);
                        o.start(t + i * 0.2);
                        o.stop(t + i * 0.2 + 0.18);
                    });
                }
                break;
            case 'allterrain':
                this.allTerrainActive = !this.allTerrainActive;
                this.abilityCooldown = 0.5;
                break;
            case 'cargo':
                this.cargoArmor = true;
                this.abilityActive = true;
                this.abilityTimer = 5.0;
                this.abilityCooldown = 10.0;
                break;
            case 'turboboost':
                this.nitroBoost = true;
                this.abilityActive = true;
                this.abilityTimer = 2.0;
                this.abilityCooldown = 6.0;
                break;
            case 'bulldoze':
                this.bulldozeActive = true;
                this.abilityActive = true;
                this.abilityTimer = 3.0;
                this.abilityCooldown = 8.0;
                break;
            case 'quickturn':
                this.vx = -this.vx * 0.7;
                this.abilityCooldown = 2.0;
                break;
            case 'ram':
                this.ramActive = true;
                this.abilityActive = true;
                this.abilityTimer = 3.0;
                this.abilityCooldown = 8.0;
                break;
            case 'honkstun':
                this.abilityActive = true;
                this.abilityTimer = 0.5;
                this.abilityCooldown = 5.0;
                if (typeof sound !== 'undefined') sound.playHonk();
                break;
        }
    }

    updateAbility(dt) {
        if (this.abilityCooldown > 0) this.abilityCooldown -= dt;
        if (this.abilityTimer > 0) {
            this.abilityTimer -= dt;
            if (this.abilityTimer <= 0) {
                this.abilityActive = false;
                this.nitroBoost = false;
                this.bulldozeActive = false;
                this.ramActive = false;
                this.cargoArmor = false;
            }
        }
        if (this.sirenOn) {
            this.sirenPhase += dt * 4;
        }
        if (this.nitroBoost) {
            this.vx += 800 * dt;
        }
    }

    draw(ctx, camera) {
        const screenX = camera.worldToScreenX(this.x);
        const screenY = camera.worldToScreenY(this.worldY);
        const suspOffset = (this.suspFront + this.suspRear) / 2;

        ctx.save();
        ctx.translate(screenX, screenY + suspOffset);
        if (this.vx < 0) ctx.scale(-1, 1);

        // Draw based on car type
        switch (this.carType) {
            case 'sportscar': this.drawSportscar(ctx); break;
            case 'pickup': this.drawPickup(ctx); break;
            case 'suv': this.drawSUV(ctx); break;
            case 'muscle': this.drawMuscle(ctx); break;
            case 'supercar': this.drawSupercar(ctx); break;
            case 'minivan': this.drawMinivan(ctx); break;
            case 'buggy': this.drawBuggy(ctx); break;
            case 'truck': this.drawTruck(ctx); break;
            case 'taxi': this.drawTaxi(ctx); break;
            case 'police': this.drawPolice(ctx); break;
            case 'ambulance': this.drawAmbulance(ctx); break;
            case 'icecream': this.drawIceCream(ctx); break;
            case 'monstertruck': this.drawMonsterTruck(ctx); break;
            case 'limo': this.drawLimo(ctx); break;
            case 'convertible': this.drawConvertible(ctx); break;
            case 'jeep': this.drawJeep(ctx); break;
            case 'van': this.drawVan(ctx); break;
            case 'wagon': this.drawWagon(ctx); break;
            case 'tractor': this.drawTractor(ctx); break;
            case 'golfcart': this.drawGolfCart(ctx); break;
            case 'armoredtruck': this.drawArmoredTruck(ctx); break;
            case 'schoolbus': this.drawSchoolBus(ctx); break;
            case 'racecar': this.drawRacecar(ctx); break;
            case 'hatchback': this.drawHatchback(ctx); break;
            case 'coupe': this.drawCoupe(ctx); break;
            case 'roadster': this.drawRoadster(ctx); break;
            case 'suv2': this.drawSUV2(ctx); break;
            case 'f1car': this.drawF1Car(ctx); break;
            case 'driftcar': this.drawDriftcar(ctx); break;
            case 'hotrod': this.drawHotrod(ctx); break;
            default: this.drawSedan(ctx); break;
        }

        // Universal car texture overlay — applies to all car types
        this.drawCarTextures(ctx);

        ctx.restore();
    }

    drawCarTextures(ctx) {
        // Metallic paint flake sparkle
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        for (let i = 0; i < 12; i++) {
            const fx = -40 + (i * 7.31) % 80;
            const fy = -15 + (i * 4.17) % 25;
            ctx.fillRect(fx, fy, 0.7, 0.7);
        }

        // Body panel shadow crease (horizontal line across body)
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(-40, 7);
        ctx.lineTo(40, 7);
        ctx.stroke();

        // Door line (vertical crease)
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(0, -2);
        ctx.lineTo(0, 12);
        ctx.stroke();

        // Door handle
        ctx.fillStyle = 'rgba(200, 200, 200, 0.4)';
        ctx.fillRect(3, 3, 5, 2);
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.lineWidth = 0.5;
        ctx.strokeRect(3, 3, 5, 2);

        // Fender well shadow (rear)
        ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
        ctx.beginPath();
        ctx.arc(-32, 18, 16, Math.PI, Math.PI * 2);
        ctx.fill();
        // Fender well shadow (front)
        ctx.beginPath();
        ctx.arc(32, 18, 16, Math.PI, Math.PI * 2);
        ctx.fill();

        // Chrome bumper strip (front)
        ctx.strokeStyle = 'rgba(200, 200, 200, 0.3)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(42, 12);
        ctx.lineTo(46, 12);
        ctx.stroke();
        // Chrome bumper strip (rear)
        ctx.beginPath();
        ctx.moveTo(-42, 12);
        ctx.lineTo(-46, 12);
        ctx.stroke();

        // License plate (rear)
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(-43, 7, 8, 4);
        ctx.strokeStyle = '#888888';
        ctx.lineWidth = 0.5;
        ctx.strokeRect(-43, 7, 8, 4);
        ctx.fillStyle = '#333333';
        ctx.font = '3px sans-serif';
        ctx.fillText('BKE', -42, 10);

        // Ground reflection/shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.06)';
        ctx.beginPath();
        ctx.ellipse(0, 22, 45, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        // Window tint gradient overlay
        ctx.fillStyle = 'rgba(0, 0, 40, 0.05)';
        ctx.fillRect(-20, -18, 45, 16);
    }

    // --- Shared helpers ---
    drawWheel(ctx, x, y, r) {
        const tireStyle = this.styleOpts.tireStyle || 'sport';
        const rimStyle = this.styleOpts.rimStyle || 'spoke';
        const rimColor = this.styleOpts.rimColor || '#AAAAAA';

        // Tire
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = '#333333';
        ctx.fill();

        if (tireStyle === 'whitewall') {
            ctx.strokeStyle = '#1a1a1a';
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.strokeStyle = '#EEEEEE';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(x, y, r - 1, 0, Math.PI * 2);
            ctx.stroke();
        } else if (tireStyle === 'offroad') {
            ctx.strokeStyle = '#1a1a1a';
            ctx.lineWidth = 4;
            ctx.stroke();
            ctx.strokeStyle = '#2A2A2A';
            ctx.lineWidth = 1.5;
            for (let t = 0; t < 10; t++) {
                const ta = this.wheelRotation + (t * Math.PI * 2 / 10);
                ctx.beginPath();
                ctx.moveTo(x + Math.cos(ta) * (r - 1), y + Math.sin(ta) * (r - 1));
                ctx.lineTo(x + Math.cos(ta) * (r + 1), y + Math.sin(ta) * (r + 1));
                ctx.stroke();
            }
        } else if (tireStyle === 'slick') {
            ctx.strokeStyle = '#111111';
            ctx.lineWidth = 3;
            ctx.stroke();
        } else if (tireStyle === 'colored') {
            ctx.strokeStyle = rimColor;
            ctx.lineWidth = 3;
            ctx.stroke();
        } else if (tireStyle === 'glow') {
            ctx.strokeStyle = '#1a1a1a';
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.shadowColor = rimColor;
            ctx.shadowBlur = 6;
            ctx.strokeStyle = rimColor;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(x, y, r + 1, 0, Math.PI * 2);
            ctx.stroke();
            ctx.shadowBlur = 0;
        } else {
            ctx.strokeStyle = '#1a1a1a';
            ctx.lineWidth = 3;
            ctx.stroke();
        }

        // Rim
        ctx.beginPath();
        ctx.arc(x, y, r - 3, 0, Math.PI * 2);
        ctx.strokeStyle = rimColor;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Hub
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fillStyle = rimColor;
        ctx.fill();

        // Rim style
        ctx.strokeStyle = rimColor;
        if (rimStyle === 'mesh') {
            ctx.lineWidth = 1;
            for (let s = 0; s < 10; s++) {
                const a = this.wheelRotation + (s * Math.PI * 2 / 10);
                ctx.beginPath();
                ctx.moveTo(x + Math.cos(a) * 3, y + Math.sin(a) * 3);
                ctx.lineTo(x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4));
                ctx.stroke();
            }
        } else if (rimStyle === 'solid') {
            ctx.beginPath();
            ctx.arc(x, y, r - 4, 0, Math.PI * 2);
            ctx.fillStyle = rimColor;
            ctx.fill();
        } else if (rimStyle === 'star') {
            ctx.lineWidth = 2;
            for (let s = 0; s < 5; s++) {
                const a = this.wheelRotation + (s * Math.PI * 2 / 5);
                const a2 = this.wheelRotation + ((s + 2) * Math.PI * 2 / 5);
                ctx.beginPath();
                ctx.moveTo(x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4));
                ctx.lineTo(x + Math.cos(a2) * (r - 4), y + Math.sin(a2) * (r - 4));
                ctx.stroke();
            }
        } else if (rimStyle === 'chrome') {
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#DDDDDD';
            for (let s = 0; s < 3; s++) {
                const a = this.wheelRotation + (s * Math.PI * 2 / 3);
                ctx.beginPath();
                ctx.moveTo(x + Math.cos(a) * 3, y + Math.sin(a) * 3);
                ctx.lineTo(x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4));
                ctx.stroke();
            }
        } else if (rimStyle === 'carbon') {
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = '#333333';
            for (let s = 0; s < 5; s++) {
                const a = this.wheelRotation + (s * Math.PI * 2 / 5);
                ctx.beginPath();
                ctx.moveTo(x + Math.cos(a) * 3, y + Math.sin(a) * 3);
                ctx.lineTo(x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4));
                ctx.stroke();
            }
        } else {
            // spoke (default)
            ctx.lineWidth = 1.5;
            for (let s = 0; s < 5; s++) {
                const a = this.wheelRotation + (s * Math.PI * 2 / 5);
                ctx.beginPath();
                ctx.moveTo(x + Math.cos(a) * 3, y + Math.sin(a) * 3);
                ctx.lineTo(x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4));
                ctx.stroke();
            }
        }
    }

    drawNitroFlame(ctx) {
        if (!this.nitroBoost) return;
        ctx.save();
        ctx.globalAlpha = 0.8;
        const flameLen = 15 + Math.random() * 10;
        ctx.fillStyle = '#0088FF';
        ctx.beginPath();
        ctx.moveTo(-48, 18);
        ctx.lineTo(-48 - flameLen, 20 + Math.random() * 4 - 2);
        ctx.lineTo(-48, 22);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#44CCFF';
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.moveTo(-48, 19);
        ctx.lineTo(-48 - flameLen * 0.6, 20);
        ctx.lineTo(-48, 21);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    drawBurnoutSmoke(ctx) {
        if (!this.abilityActive || this.config.ability !== 'burnout') return;
        ctx.save();
        ctx.globalAlpha = 0.3 + Math.random() * 0.2;
        for (let i = 0; i < 3; i++) {
            ctx.fillStyle = '#AAAAAA';
            ctx.beginPath();
            const ox = -35 + Math.random() * 10 - 5;
            const oy = 32 + Math.random() * 6;
            ctx.arc(ox, oy, 6 + Math.random() * 8, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    drawSirenLights(ctx) {
        if (!this.sirenOn) return;
        const phase = Math.sin(this.sirenPhase * Math.PI) > 0;
        ctx.save();
        ctx.globalAlpha = 0.9;
        // Red light
        ctx.fillStyle = phase ? '#FF0000' : '#880000';
        ctx.beginPath();
        ctx.arc(-5, -28, 3, 0, Math.PI * 2);
        ctx.fill();
        // Blue light
        ctx.fillStyle = !phase ? '#0044FF' : '#000088';
        ctx.beginPath();
        ctx.arc(5, -28, 3, 0, Math.PI * 2);
        ctx.fill();
        // Glow
        if (phase) {
            ctx.globalAlpha = 0.15;
            ctx.fillStyle = '#FF0000';
            ctx.beginPath();
            ctx.arc(-5, -28, 20, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.globalAlpha = 0.15;
            ctx.fillStyle = '#0044FF';
            ctx.beginPath();
            ctx.arc(5, -28, 20, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    _darken(hex, factor) {
        hex = hex.replace('#', '');
        const r = Math.max(0, Math.round(parseInt(hex.substring(0, 2), 16) * factor));
        const g = Math.max(0, Math.round(parseInt(hex.substring(2, 4), 16) * factor));
        const b = Math.max(0, Math.round(parseInt(hex.substring(4, 6), 16) * factor));
        return '#' + r.toString(16).padStart(2, '0') + g.toString(16).padStart(2, '0') + b.toString(16).padStart(2, '0');
    }

    // ===== CAR TYPE DRAWINGS =====
    // All cars use: wheelR=14, axleY=WHEEL_RADIUS (20), body bottom ~12-16

    drawSedan(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        const w = this.config.windowColor;
        // Wheels
        this.drawWheel(ctx, -32, 20, 14);
        this.drawWheel(ctx, 32, 20, 14);
        // Body
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-44, 14); ctx.lineTo(46, 14);
        ctx.lineTo(46, 0); ctx.lineTo(-44, 0);
        ctx.closePath();
        ctx.fill();
        // Cabin
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-18, 0); ctx.lineTo(-12, -18);
        ctx.lineTo(18, -18); ctx.lineTo(28, 0);
        ctx.closePath();
        ctx.fill();
        // Outline
        ctx.strokeStyle = a; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-44, 14); ctx.lineTo(-44, 0); ctx.lineTo(-18, 0);
        ctx.lineTo(-12, -18); ctx.lineTo(18, -18); ctx.lineTo(28, 0);
        ctx.lineTo(46, 0); ctx.lineTo(46, 14); ctx.stroke();
        // Windshield
        ctx.fillStyle = w;
        ctx.beginPath();
        ctx.moveTo(18, -1); ctx.lineTo(17, -16); ctx.lineTo(26, -1);
        ctx.closePath(); ctx.fill();
        // Rear window
        ctx.fillStyle = w;
        ctx.beginPath();
        ctx.moveTo(-16, -1); ctx.lineTo(-11, -16); ctx.lineTo(-4, -16); ctx.lineTo(-3, -1);
        ctx.closePath(); ctx.fill();
        // Side window
        ctx.fillStyle = w; ctx.globalAlpha = 0.8;
        ctx.beginPath();
        ctx.moveTo(-1, -1); ctx.lineTo(-2, -16); ctx.lineTo(15, -16); ctx.lineTo(16, -1);
        ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
        // Headlight
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath(); ctx.ellipse(45, 4, 3, 4, 0, 0, Math.PI * 2); ctx.fill();
        // Taillight
        ctx.fillStyle = '#FF2222';
        ctx.beginPath(); ctx.ellipse(-43, 4, 2, 4, 0, 0, Math.PI * 2); ctx.fill();
        // Door line
        ctx.strokeStyle = a; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(6, 14); ctx.stroke();
        // Handle
        ctx.fillStyle = '#888'; ctx.fillRect(9, 5, 5, 2);
        // Bottom trim
        ctx.fillStyle = '#333'; ctx.fillRect(-40, 13, 80, 2);
    }

    drawSportscar(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        const w = this.config.windowColor;
        this.drawWheel(ctx, -30, 20, 14);
        this.drawWheel(ctx, 34, 20, 14);
        // Low body
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-42, 16); ctx.lineTo(50, 16);
        ctx.lineTo(52, 4); ctx.lineTo(-40, 6);
        ctx.closePath(); ctx.fill();
        // Sleek cabin (very low)
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-10, 6); ctx.lineTo(-4, -10);
        ctx.lineTo(20, -10); ctx.lineTo(32, 4);
        ctx.closePath(); ctx.fill();
        // Outline
        ctx.strokeStyle = a; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-42, 16); ctx.lineTo(-40, 6); ctx.lineTo(-10, 6);
        ctx.lineTo(-4, -10); ctx.lineTo(20, -10); ctx.lineTo(32, 4);
        ctx.lineTo(52, 4); ctx.lineTo(50, 16); ctx.stroke();
        // Windshield (steep)
        ctx.fillStyle = w;
        ctx.beginPath();
        ctx.moveTo(18, 5); ctx.lineTo(19, -9); ctx.lineTo(30, 5);
        ctx.closePath(); ctx.fill();
        // Side window
        ctx.fillStyle = w; ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.moveTo(0, 5); ctx.lineTo(-2, -9); ctx.lineTo(17, -9); ctx.lineTo(16, 5);
        ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
        // Spoiler
        ctx.fillStyle = a;
        ctx.fillRect(-44, 2, 8, 2);
        ctx.fillRect(-46, 0, 2, 4);
        ctx.fillRect(-36, 0, 2, 4);
        // Headlight (aggressive)
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath(); ctx.ellipse(50, 8, 2, 3, 0, 0, Math.PI * 2); ctx.fill();
        // Air intake
        ctx.fillStyle = '#222';
        ctx.fillRect(40, 10, 10, 4);
        // Bottom trim
        ctx.fillStyle = '#222'; ctx.fillRect(-38, 15, 86, 2);
        this.drawNitroFlame(ctx);
    }

    drawPickup(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        const w = this.config.windowColor;
        this.drawWheel(ctx, -34, 22, 16);
        this.drawWheel(ctx, 30, 22, 16);
        // Bed (flat back)
        ctx.fillStyle = c;
        ctx.fillRect(-50, 2, 30, 18);
        // Cabin
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-20, 2); ctx.lineTo(-20, -16);
        ctx.lineTo(10, -16); ctx.lineTo(20, 0);
        ctx.lineTo(44, 0); ctx.lineTo(44, 18);
        ctx.lineTo(-20, 18);
        ctx.closePath(); ctx.fill();
        // Bed wall
        ctx.strokeStyle = a; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-50, 2); ctx.lineTo(-50, 18);
        ctx.moveTo(-50, 2); ctx.lineTo(-20, 2);
        ctx.stroke();
        // Outline
        ctx.strokeStyle = a; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-50, 18); ctx.lineTo(-50, 2); ctx.lineTo(-20, 2);
        ctx.lineTo(-20, -16); ctx.lineTo(10, -16); ctx.lineTo(20, 0);
        ctx.lineTo(44, 0); ctx.lineTo(44, 18); ctx.stroke();
        // Windshield
        ctx.fillStyle = w;
        ctx.beginPath();
        ctx.moveTo(8, 1); ctx.lineTo(9, -14); ctx.lineTo(18, 1);
        ctx.closePath(); ctx.fill();
        // Side window
        ctx.fillStyle = w; ctx.globalAlpha = 0.8;
        ctx.fillRect(-18, -14, 24, 14);
        ctx.globalAlpha = 1;
        // Headlight
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath(); ctx.ellipse(43, 6, 3, 4, 0, 0, Math.PI * 2); ctx.fill();
        // Taillight
        ctx.fillStyle = '#FF2222';
        ctx.fillRect(-50, 4, 3, 6);
        // Bumpers
        ctx.fillStyle = '#666'; ctx.fillRect(42, 12, 4, 6);
        ctx.fillRect(-52, 12, 4, 6);
        this.drawBurnoutSmoke(ctx);
    }

    drawSUV(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        const w = this.config.windowColor;
        this.drawWheel(ctx, -32, 22, 15);
        this.drawWheel(ctx, 32, 22, 15);
        // Tall body
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-44, 16); ctx.lineTo(44, 16);
        ctx.lineTo(44, -2); ctx.lineTo(-44, -2);
        ctx.closePath(); ctx.fill();
        // Tall cabin
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-22, -2); ctx.lineTo(-18, -22);
        ctx.lineTo(22, -22); ctx.lineTo(30, -2);
        ctx.closePath(); ctx.fill();
        // Roof rack
        ctx.strokeStyle = '#666'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-16, -22); ctx.lineTo(20, -22);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-12, -24); ctx.lineTo(-12, -22);
        ctx.moveTo(0, -24); ctx.lineTo(0, -22);
        ctx.moveTo(12, -24); ctx.lineTo(12, -22);
        ctx.stroke();
        ctx.strokeStyle = '#666'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(-14, -24); ctx.lineTo(14, -24); ctx.stroke();
        // Outline
        ctx.strokeStyle = a; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-44, 16); ctx.lineTo(-44, -2); ctx.lineTo(-22, -2);
        ctx.lineTo(-18, -22); ctx.lineTo(22, -22); ctx.lineTo(30, -2);
        ctx.lineTo(44, -2); ctx.lineTo(44, 16); ctx.stroke();
        // Windows
        ctx.fillStyle = w;
        ctx.beginPath(); ctx.moveTo(20, -3); ctx.lineTo(21, -20);
        ctx.lineTo(28, -3); ctx.closePath(); ctx.fill();
        ctx.fillStyle = w; ctx.globalAlpha = 0.8;
        ctx.fillRect(-14, -20, 32, 16);
        ctx.globalAlpha = 1;
        // Headlight
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath(); ctx.ellipse(43, 4, 3, 5, 0, 0, Math.PI * 2); ctx.fill();
        // Taillight
        ctx.fillStyle = '#FF2222';
        ctx.beginPath(); ctx.ellipse(-43, 4, 2, 5, 0, 0, Math.PI * 2); ctx.fill();
        // Bottom trim
        ctx.fillStyle = '#444'; ctx.fillRect(-42, 14, 84, 3);
    }

    drawMuscle(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        const w = this.config.windowColor;
        this.drawWheel(ctx, -32, 20, 14);
        this.drawWheel(ctx, 34, 20, 14);
        // Wide aggressive body
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-46, 14); ctx.lineTo(48, 14);
        ctx.lineTo(50, 2); ctx.lineTo(-44, 4);
        ctx.closePath(); ctx.fill();
        // Cabin
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-12, 4); ctx.lineTo(-8, -14);
        ctx.lineTo(14, -14); ctx.lineTo(24, 2);
        ctx.closePath(); ctx.fill();
        // Racing stripe
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(-44, 6, 92, 3);
        // Hood scoop
        ctx.fillStyle = '#222';
        ctx.fillRect(30, 0, 14, 4);
        ctx.fillStyle = '#111';
        ctx.fillRect(32, -2, 10, 3);
        // Outline
        ctx.strokeStyle = a; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-46, 14); ctx.lineTo(-44, 4); ctx.lineTo(-12, 4);
        ctx.lineTo(-8, -14); ctx.lineTo(14, -14); ctx.lineTo(24, 2);
        ctx.lineTo(50, 2); ctx.lineTo(48, 14); ctx.stroke();
        // Windshield
        ctx.fillStyle = w;
        ctx.beginPath();
        ctx.moveTo(12, 3); ctx.lineTo(13, -12); ctx.lineTo(22, 3);
        ctx.closePath(); ctx.fill();
        // Side window
        ctx.fillStyle = w; ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.moveTo(-6, 3); ctx.lineTo(-6, -12); ctx.lineTo(11, -12); ctx.lineTo(10, 3);
        ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
        // Headlights (dual)
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath(); ctx.arc(48, 6, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(48, 12, 2, 0, Math.PI * 2); ctx.fill();
        // Taillight
        ctx.fillStyle = '#FF2222';
        ctx.fillRect(-46, 6, 3, 6);
        // Exhaust tips
        ctx.fillStyle = '#666';
        ctx.beginPath(); ctx.ellipse(-46, 12, 3, 2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(-46, 8, 3, 2, 0, 0, Math.PI * 2); ctx.fill();
        this.drawBurnoutSmoke(ctx);
    }

    drawSupercar(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        const w = this.config.windowColor;
        this.drawWheel(ctx, -30, 20, 14);
        this.drawWheel(ctx, 34, 20, 14);
        // Ultra-low body
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-42, 16); ctx.lineTo(54, 16);
        ctx.lineTo(56, 6); ctx.quadraticCurveTo(50, 2, 36, 2);
        ctx.lineTo(-38, 6); ctx.quadraticCurveTo(-44, 8, -42, 16);
        ctx.fill();
        // Teardrop cabin
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-6, 6); ctx.quadraticCurveTo(-2, -10, 10, -10);
        ctx.lineTo(20, -10); ctx.quadraticCurveTo(30, -6, 34, 2);
        ctx.closePath(); ctx.fill();
        // Outline
        ctx.strokeStyle = a; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-42, 16); ctx.lineTo(-38, 6); ctx.lineTo(-6, 6);
        ctx.quadraticCurveTo(-2, -10, 10, -10); ctx.lineTo(20, -10);
        ctx.quadraticCurveTo(30, -6, 34, 2); ctx.lineTo(56, 6);
        ctx.lineTo(54, 16); ctx.stroke();
        // Windshield
        ctx.fillStyle = w;
        ctx.beginPath();
        ctx.moveTo(18, 3); ctx.lineTo(19, -8); ctx.lineTo(32, 3);
        ctx.closePath(); ctx.fill();
        // Side scoop
        ctx.fillStyle = '#111';
        ctx.beginPath();
        ctx.moveTo(-16, 8); ctx.lineTo(-8, 6); ctx.lineTo(-8, 12); ctx.lineTo(-16, 14);
        ctx.closePath(); ctx.fill();
        // Big rear wing
        ctx.fillStyle = a;
        ctx.fillRect(-46, 0, 10, 2);
        ctx.fillRect(-48, -4, 2, 6);
        ctx.fillRect(-36, -4, 2, 6);
        ctx.fillRect(-50, -4, 16, 2);
        // LED headlights
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(52, 8, 4, 1);
        ctx.fillRect(52, 11, 4, 1);
        // Taillight strip
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(-42, 8, 6, 2);
        this.drawNitroFlame(ctx);
    }

    drawMinivan(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        const w = this.config.windowColor;
        this.drawWheel(ctx, -34, 22, 14);
        this.drawWheel(ctx, 32, 22, 14);
        // Tall boxy body
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-46, 16); ctx.lineTo(42, 16);
        ctx.lineTo(42, -2); ctx.lineTo(-46, -2);
        ctx.closePath(); ctx.fill();
        // Tall cabin (integrated)
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-30, -2); ctx.lineTo(-26, -22);
        ctx.lineTo(30, -22); ctx.lineTo(36, -2);
        ctx.closePath(); ctx.fill();
        // Outline
        ctx.strokeStyle = a; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-46, 16); ctx.lineTo(-46, -2); ctx.lineTo(-30, -2);
        ctx.lineTo(-26, -22); ctx.lineTo(30, -22); ctx.lineTo(36, -2);
        ctx.lineTo(42, -2); ctx.lineTo(42, 16); ctx.stroke();
        // Big windows
        ctx.fillStyle = w;
        ctx.beginPath(); ctx.moveTo(28, -3); ctx.lineTo(29, -20);
        ctx.lineTo(34, -3); ctx.closePath(); ctx.fill();
        ctx.fillStyle = w; ctx.globalAlpha = 0.8;
        ctx.fillRect(-24, -20, 50, 16);
        ctx.globalAlpha = 1;
        // Sliding door track
        ctx.strokeStyle = a; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(0, 16); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-15, -2); ctx.lineTo(-15, 16); ctx.stroke();
        // Door handle
        ctx.fillStyle = '#888'; ctx.fillRect(-12, 5, 5, 2);
        // Headlight
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath(); ctx.ellipse(41, 4, 3, 5, 0, 0, Math.PI * 2); ctx.fill();
        // Taillight
        ctx.fillStyle = '#FF2222';
        ctx.beginPath(); ctx.ellipse(-45, 4, 2, 5, 0, 0, Math.PI * 2); ctx.fill();
    }

    drawBuggy(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        this.drawWheel(ctx, -30, 22, 16);
        this.drawWheel(ctx, 30, 22, 16);
        // Roll cage frame (open, no body panels)
        ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.lineCap = 'round';
        // Bottom rails
        ctx.beginPath(); ctx.moveTo(-38, 14); ctx.lineTo(38, 14); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-38, 16); ctx.lineTo(38, 16); ctx.stroke();
        // Uprights
        ctx.beginPath(); ctx.moveTo(-20, 14); ctx.lineTo(-16, -10); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(20, 14); ctx.lineTo(16, -10); ctx.stroke();
        // Top bars
        ctx.beginPath(); ctx.moveTo(-16, -10); ctx.lineTo(16, -10); ctx.stroke();
        // Cross brace
        ctx.strokeStyle = a; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-18, 14); ctx.lineTo(14, -10); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(18, 14); ctx.lineTo(-14, -10); ctx.stroke();
        // Seat
        ctx.fillStyle = '#222';
        ctx.fillRect(-8, 2, 16, 12);
        // Engine (rear)
        ctx.fillStyle = '#444';
        ctx.fillRect(-36, 6, 14, 8);
        // Headlight
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath(); ctx.arc(36, 10, 3, 0, Math.PI * 2); ctx.fill();
        // Flag
        ctx.strokeStyle = '#FF4400'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-16, -10); ctx.lineTo(-16, -22); ctx.stroke();
        ctx.fillStyle = '#FF4400';
        ctx.fillRect(-16, -22, 8, 5);
    }

    drawTruck(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        const w = this.config.windowColor;
        const wr = 12; // wheel radius
        const wy = 26; // wheel Y
        // 18-wheeler: 9 visible wheels on this side
        // Front steer axle (1 wheel visible)
        this.drawWheel(ctx, 38, wy, wr);
        // Cab rear tandem axles (2 wheels visible, close together)
        this.drawWheel(ctx, 10, wy, wr);
        this.drawWheel(ctx, -2, wy, wr);
        // Trailer tandem axles (4 wheels visible at rear, paired)
        this.drawWheel(ctx, -52, wy, wr);
        this.drawWheel(ctx, -64, wy, wr);
        // Trailer mid axles
        this.drawWheel(ctx, -38, wy, wr);
        this.drawWheel(ctx, -26, wy, wr);
        // Extra detail wheels (dual tires shown as slightly offset darker circles)
        ctx.globalAlpha = 0.3;
        this.drawWheel(ctx, -52, wy - 1, wr - 1);
        this.drawWheel(ctx, -64, wy - 1, wr - 1);
        ctx.globalAlpha = 1;

        // Trailer body
        ctx.fillStyle = '#888888';
        ctx.fillRect(-72, -18, 68, 34);
        ctx.strokeStyle = '#666'; ctx.lineWidth = 1.5;
        ctx.strokeRect(-72, -18, 68, 34);
        // Trailer rivets
        ctx.fillStyle = '#777';
        for (let i = 0; i < 6; i++) {
            ctx.beginPath(); ctx.arc(-68 + i * 11, -16, 1.5, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(-68 + i * 11, 14, 1.5, 0, Math.PI * 2); ctx.fill();
        }
        // Trailer mud flaps
        ctx.fillStyle = '#333';
        ctx.fillRect(-68, 16, 6, 8);
        ctx.fillRect(-48, 16, 6, 8);

        // Cab body
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-4, 16); ctx.lineTo(50, 16);
        ctx.lineTo(50, -2); ctx.lineTo(-4, -2);
        ctx.closePath(); ctx.fill();
        // Cabin top
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-4, -2); ctx.lineTo(0, -22);
        ctx.lineTo(24, -22); ctx.lineTo(32, -2);
        ctx.closePath(); ctx.fill();
        // Cab outline
        ctx.strokeStyle = a; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-4, 16); ctx.lineTo(-4, -2); ctx.lineTo(0, -22);
        ctx.lineTo(24, -22); ctx.lineTo(32, -2); ctx.lineTo(50, -2);
        ctx.lineTo(50, 16); ctx.stroke();
        // Windshield
        ctx.fillStyle = w;
        ctx.beginPath();
        ctx.moveTo(22, -3); ctx.lineTo(23, -20); ctx.lineTo(30, -3);
        ctx.closePath(); ctx.fill();
        // Side window
        ctx.fillStyle = w; ctx.globalAlpha = 0.8;
        ctx.fillRect(2, -20, 18, 16);
        ctx.globalAlpha = 1;
        // Door line
        ctx.strokeStyle = a; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(14, -2); ctx.lineTo(14, 16); ctx.stroke();
        // Door handle
        ctx.fillStyle = '#888'; ctx.fillRect(16, 6, 4, 2);
        // Headlights
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath(); ctx.arc(49, 4, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(49, 10, 3, 0, Math.PI * 2); ctx.fill();
        // Taillights on trailer
        ctx.fillStyle = '#FF2222';
        ctx.fillRect(-72, 0, 3, 6);
        ctx.fillRect(-72, 10, 3, 6);
        // Exhaust stacks (chrome pipes)
        ctx.fillStyle = '#999';
        ctx.fillRect(-2, -22, 3, -12);
        ctx.fillRect(26, -22, 3, -12);
        // Stack caps
        ctx.fillStyle = '#777';
        ctx.beginPath(); ctx.arc(0, -34, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(28, -34, 3, 0, Math.PI * 2); ctx.fill();
        // Front bumper (chrome)
        ctx.fillStyle = '#AAA';
        ctx.fillRect(48, 10, 4, 6);
        // Fuel tank (cylindrical, between axles)
        ctx.fillStyle = '#555';
        ctx.beginPath(); ctx.ellipse(22, 14, 8, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#444'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(22, 14, 8, 4, 0, 0, Math.PI * 2); ctx.stroke();
        // Cab visor
        ctx.fillStyle = a;
        ctx.fillRect(0, -24, 24, 3);
    }

    drawTaxi(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        const w = this.config.windowColor;
        this.drawWheel(ctx, -32, 20, 14);
        this.drawWheel(ctx, 32, 20, 14);
        // Standard sedan body (yellow)
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-44, 14); ctx.lineTo(46, 14);
        ctx.lineTo(46, 0); ctx.lineTo(-44, 0);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-18, 0); ctx.lineTo(-12, -18);
        ctx.lineTo(18, -18); ctx.lineTo(28, 0);
        ctx.closePath(); ctx.fill();
        // Taxi sign on roof
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(-6, -24, 16, 6);
        ctx.strokeStyle = '#000'; ctx.lineWidth = 1;
        ctx.strokeRect(-6, -24, 16, 6);
        ctx.fillStyle = '#000';
        ctx.font = 'bold 5px Arial';
        ctx.fillText('TAXI', -3, -20);
        // Checker stripe
        ctx.fillStyle = '#000';
        for (let i = 0; i < 8; i++) {
            if (i % 2 === 0) ctx.fillRect(-30 + i * 9, 10, 9, 3);
        }
        // Outline + windows (same as sedan)
        ctx.strokeStyle = a; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-44, 14); ctx.lineTo(-44, 0); ctx.lineTo(-18, 0);
        ctx.lineTo(-12, -18); ctx.lineTo(18, -18); ctx.lineTo(28, 0);
        ctx.lineTo(46, 0); ctx.lineTo(46, 14); ctx.stroke();
        ctx.fillStyle = w;
        ctx.beginPath(); ctx.moveTo(18, -1); ctx.lineTo(17, -16); ctx.lineTo(26, -1); ctx.closePath(); ctx.fill();
        ctx.fillStyle = w; ctx.globalAlpha = 0.8;
        ctx.fillRect(-10, -16, 26, 14); ctx.globalAlpha = 1;
        // Headlight
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath(); ctx.ellipse(45, 4, 3, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FF2222';
        ctx.beginPath(); ctx.ellipse(-43, 4, 2, 4, 0, 0, Math.PI * 2); ctx.fill();
    }

    drawPolice(ctx) {
        const c = this.config.bodyColor; // black
        const a = this.config.accentColor; // white
        const w = this.config.windowColor;
        this.drawWheel(ctx, -32, 20, 14);
        this.drawWheel(ctx, 32, 20, 14);
        // Body (black and white)
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-44, 14); ctx.lineTo(46, 14);
        ctx.lineTo(46, 0); ctx.lineTo(-44, 0);
        ctx.closePath(); ctx.fill();
        // White doors
        ctx.fillStyle = a;
        ctx.fillRect(-20, 0, 40, 14);
        // Cabin
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-18, 0); ctx.lineTo(-12, -18);
        ctx.lineTo(18, -18); ctx.lineTo(28, 0);
        ctx.closePath(); ctx.fill();
        // Light bar
        ctx.fillStyle = '#444';
        ctx.fillRect(-10, -22, 24, 4);
        // Outline
        ctx.strokeStyle = '#333'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-44, 14); ctx.lineTo(-44, 0); ctx.lineTo(-18, 0);
        ctx.lineTo(-12, -18); ctx.lineTo(18, -18); ctx.lineTo(28, 0);
        ctx.lineTo(46, 0); ctx.lineTo(46, 14); ctx.stroke();
        // Windows
        ctx.fillStyle = w;
        ctx.beginPath(); ctx.moveTo(18, -1); ctx.lineTo(17, -16); ctx.lineTo(26, -1); ctx.closePath(); ctx.fill();
        ctx.fillStyle = w; ctx.globalAlpha = 0.8;
        ctx.fillRect(-10, -16, 26, 14); ctx.globalAlpha = 1;
        // "POLICE" text
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 6px Arial';
        ctx.fillText('POLICE', -14, 10);
        // Badge
        ctx.fillStyle = '#FFD700';
        ctx.beginPath(); ctx.arc(8, 8, 3, 0, Math.PI * 2); ctx.fill();
        // Headlight
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath(); ctx.ellipse(45, 4, 3, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FF2222';
        ctx.beginPath(); ctx.ellipse(-43, 4, 2, 4, 0, 0, Math.PI * 2); ctx.fill();
        // Push bar
        ctx.strokeStyle = '#888'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(46, 2); ctx.lineTo(50, 2); ctx.lineTo(50, 12); ctx.lineTo(46, 12); ctx.stroke();
        this.drawSirenLights(ctx);
    }

    drawAmbulance(ctx) {
        const c = this.config.bodyColor; // white
        const a = this.config.accentColor; // red
        const w = this.config.windowColor;
        this.drawWheel(ctx, -34, 22, 14);
        this.drawWheel(ctx, 32, 22, 14);
        // Tall boxy body
        ctx.fillStyle = c;
        ctx.fillRect(-48, -18, 90, 34);
        // Red stripe
        ctx.fillStyle = a;
        ctx.fillRect(-48, 4, 90, 5);
        // Cab windshield area
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(30, -18); ctx.lineTo(42, -6);
        ctx.lineTo(42, 16); ctx.lineTo(30, 16);
        ctx.closePath(); ctx.fill();
        // Outline
        ctx.strokeStyle = '#CCC'; ctx.lineWidth = 1.5;
        ctx.strokeRect(-48, -18, 90, 34);
        // Windshield
        ctx.fillStyle = w;
        ctx.beginPath();
        ctx.moveTo(30, -16); ctx.lineTo(40, -6); ctx.lineTo(40, 4); ctx.lineTo(30, 4);
        ctx.closePath(); ctx.fill();
        // Side windows
        ctx.fillStyle = w; ctx.globalAlpha = 0.5;
        ctx.fillRect(-40, -16, 30, 12);
        ctx.globalAlpha = 1;
        // Cross symbol
        ctx.fillStyle = a;
        ctx.fillRect(-26, -14, 10, 3);
        ctx.fillRect(-23, -17, 3, 10);
        // Light bar
        ctx.fillStyle = '#444';
        ctx.fillRect(-10, -22, 24, 4);
        // Headlight
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath(); ctx.ellipse(41, 8, 3, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FF2222';
        ctx.beginPath(); ctx.ellipse(-47, 8, 2, 4, 0, 0, Math.PI * 2); ctx.fill();
        this.drawSirenLights(ctx);
    }

    drawIceCream(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        const w = this.config.windowColor;
        this.drawWheel(ctx, -32, 22, 14);
        this.drawWheel(ctx, 30, 22, 14);
        // Boxy van body
        ctx.fillStyle = c;
        ctx.fillRect(-44, -16, 80, 32);
        // Wavy stripe
        ctx.strokeStyle = '#44DDFF'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-44, 4);
        for (let i = 0; i < 8; i++) {
            ctx.quadraticCurveTo(-34 + i * 10, i % 2 === 0 ? -2 : 10, -24 + i * 10, 4);
        }
        ctx.stroke();
        // Serving window
        ctx.fillStyle = '#222';
        ctx.fillRect(-30, -12, 18, 14);
        ctx.strokeStyle = '#FFF'; ctx.lineWidth = 1;
        ctx.strokeRect(-30, -12, 18, 14);
        // Windshield
        ctx.fillStyle = w;
        ctx.beginPath();
        ctx.moveTo(24, -14); ctx.lineTo(36, -4);
        ctx.lineTo(36, 4); ctx.lineTo(24, 4);
        ctx.closePath(); ctx.fill();
        // Outline
        ctx.strokeStyle = a; ctx.lineWidth = 1.5;
        ctx.strokeRect(-44, -16, 80, 32);
        // Ice cream cone on top
        ctx.fillStyle = '#DDAA66';
        ctx.beginPath();
        ctx.moveTo(-2, -16); ctx.lineTo(2, -16);
        ctx.lineTo(4, -24); ctx.lineTo(-4, -24);
        ctx.closePath(); ctx.fill();
        // Scoop
        ctx.fillStyle = '#FF88AA';
        ctx.beginPath(); ctx.arc(0, -26, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#88DDFF';
        ctx.beginPath(); ctx.arc(-3, -29, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFDD88';
        ctx.beginPath(); ctx.arc(3, -29, 4, 0, Math.PI * 2); ctx.fill();
        // Headlight
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath(); ctx.arc(35, 8, 3, 0, Math.PI * 2); ctx.fill();
    }

    drawMonsterTruck(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        const w = this.config.windowColor;
        // HUGE wheels
        this.drawWheel(ctx, -32, 20, 22);
        this.drawWheel(ctx, 32, 20, 22);
        // Suspension struts
        ctx.strokeStyle = '#888'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-32, 0); ctx.lineTo(-32, 20); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(32, 0); ctx.lineTo(32, 20); ctx.stroke();
        // Lifted body
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-44, 4); ctx.lineTo(46, 4);
        ctx.lineTo(46, -8); ctx.lineTo(-44, -8);
        ctx.closePath(); ctx.fill();
        // Cabin
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-16, -8); ctx.lineTo(-12, -26);
        ctx.lineTo(14, -26); ctx.lineTo(22, -8);
        ctx.closePath(); ctx.fill();
        // Outline
        ctx.strokeStyle = a; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-44, 4); ctx.lineTo(-44, -8); ctx.lineTo(-16, -8);
        ctx.lineTo(-12, -26); ctx.lineTo(14, -26); ctx.lineTo(22, -8);
        ctx.lineTo(46, -8); ctx.lineTo(46, 4); ctx.stroke();
        // Flame decal
        ctx.fillStyle = '#FF4400';
        ctx.beginPath();
        ctx.moveTo(30, -6); ctx.lineTo(44, -4);
        ctx.lineTo(38, 0); ctx.lineTo(44, 2);
        ctx.lineTo(30, 2);
        ctx.closePath(); ctx.fill();
        // Windshield
        ctx.fillStyle = w;
        ctx.beginPath(); ctx.moveTo(12, -9); ctx.lineTo(13, -24); ctx.lineTo(20, -9);
        ctx.closePath(); ctx.fill();
        // Headlight
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath(); ctx.arc(45, -4, 3, 0, Math.PI * 2); ctx.fill();
        // Flag
        ctx.strokeStyle = '#FF0000'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, -38); ctx.stroke();
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(0, -38, 10, 6);
    }

    drawLimo(ctx) {
        const c = this.config.bodyColor; // black
        const a = this.config.accentColor;
        const w = this.config.windowColor;
        // Extra long - 3 axles
        this.drawWheel(ctx, -50, 20, 14);
        this.drawWheel(ctx, -10, 20, 14);
        this.drawWheel(ctx, 44, 20, 14);
        // Long body
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-60, 14); ctx.lineTo(56, 14);
        ctx.lineTo(56, 0); ctx.lineTo(-60, 0);
        ctx.closePath(); ctx.fill();
        // Cabin (long, low)
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-40, 0); ctx.lineTo(-36, -16);
        ctx.lineTo(30, -16); ctx.lineTo(40, 0);
        ctx.closePath(); ctx.fill();
        // Outline
        ctx.strokeStyle = a; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-60, 14); ctx.lineTo(-60, 0); ctx.lineTo(-40, 0);
        ctx.lineTo(-36, -16); ctx.lineTo(30, -16); ctx.lineTo(40, 0);
        ctx.lineTo(56, 0); ctx.lineTo(56, 14); ctx.stroke();
        // Tinted windows (many sections)
        ctx.fillStyle = w; ctx.globalAlpha = 0.6;
        ctx.fillRect(-34, -14, 14, 12);
        ctx.fillRect(-18, -14, 14, 12);
        ctx.fillRect(-2, -14, 14, 12);
        ctx.fillRect(14, -14, 14, 12);
        ctx.globalAlpha = 1;
        // Windshield
        ctx.fillStyle = w;
        ctx.beginPath(); ctx.moveTo(28, -1); ctx.lineTo(29, -14); ctx.lineTo(38, -1); ctx.closePath(); ctx.fill();
        // Chrome trim
        ctx.fillStyle = '#CCCCCC';
        ctx.fillRect(-58, 13, 112, 1);
        ctx.fillRect(-58, 0, 112, 1);
        // Headlight
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath(); ctx.ellipse(55, 4, 3, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FF2222';
        ctx.beginPath(); ctx.ellipse(-59, 4, 2, 4, 0, 0, Math.PI * 2); ctx.fill();
    }

    drawConvertible(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        const w = this.config.windowColor;
        this.drawWheel(ctx, -30, 20, 14);
        this.drawWheel(ctx, 32, 20, 14);
        // Body
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-42, 14); ctx.lineTo(46, 14);
        ctx.lineTo(48, 2); ctx.lineTo(-40, 4);
        ctx.closePath(); ctx.fill();
        // No roof / open top - just a small windshield frame
        ctx.fillStyle = w;
        ctx.beginPath();
        ctx.moveTo(24, 3); ctx.lineTo(22, -12); ctx.lineTo(28, -12); ctx.lineTo(30, 3);
        ctx.closePath(); ctx.fill();
        // Windshield frame
        ctx.strokeStyle = '#888'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(22, 3); ctx.lineTo(22, -12); ctx.lineTo(28, -12); ctx.lineTo(30, 3); ctx.stroke();
        // Interior (visible seats)
        ctx.fillStyle = '#AA6644';
        ctx.fillRect(-10, 2, 30, 8);
        // Headrests
        ctx.fillStyle = '#886633';
        ctx.fillRect(-6, -2, 6, 6);
        ctx.fillRect(12, -2, 6, 6);
        // Steering wheel visible
        ctx.strokeStyle = '#333'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(18, 2, 4, 0, Math.PI * 2); ctx.stroke();
        // Body outline
        ctx.strokeStyle = a; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-42, 14); ctx.lineTo(-40, 4); ctx.lineTo(48, 2); ctx.lineTo(46, 14);
        ctx.stroke();
        // Tail fin (classic touch)
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-40, 4); ctx.lineTo(-44, -2); ctx.lineTo(-40, 2);
        ctx.closePath(); ctx.fill();
        // Headlight
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath(); ctx.ellipse(47, 6, 3, 3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FF2222';
        ctx.beginPath(); ctx.ellipse(-41, 6, 2, 3, 0, 0, Math.PI * 2); ctx.fill();
        // Chrome bumper
        ctx.fillStyle = '#CCC';
        ctx.fillRect(44, 8, 4, 5);
        ctx.fillRect(-44, 8, 4, 5);
        this.drawNitroFlame(ctx);
    }

    drawJeep(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        const w = this.config.windowColor;
        // Big off-road wheels
        this.drawWheel(ctx, -34, 22, 16);
        this.drawWheel(ctx, 34, 22, 16);
        // Boxy body - flat hood, military style
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-46, 14); ctx.lineTo(48, 14);
        ctx.lineTo(48, -2); ctx.lineTo(-46, -2);
        ctx.closePath(); ctx.fill();
        // Flat hood (front)
        ctx.fillStyle = this._darken(c, 0.9);
        ctx.fillRect(20, -2, 28, 16);
        // Hood slats (grille vents)
        ctx.strokeStyle = this._darken(c, 0.6); ctx.lineWidth = 1;
        for (let i = 0; i < 5; i++) {
            ctx.beginPath();
            ctx.moveTo(24 + i * 5, 0);
            ctx.lineTo(24 + i * 5, 10);
            ctx.stroke();
        }
        // Open top - no roof, just roll cage bars
        ctx.strokeStyle = '#555'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        // Windshield frame (upright, boxy)
        ctx.beginPath(); ctx.moveTo(18, -2); ctx.lineTo(18, -20); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(-6, -20); ctx.stroke();
        // Top bar connecting windshield posts
        ctx.beginPath(); ctx.moveTo(-6, -20); ctx.lineTo(18, -20); ctx.stroke();
        // Rear roll cage uprights
        ctx.beginPath(); ctx.moveTo(-30, -2); ctx.lineTo(-30, -18); ctx.stroke();
        // Rear top bar
        ctx.beginPath(); ctx.moveTo(-30, -18); ctx.lineTo(-6, -20); ctx.stroke();
        // Cross brace
        ctx.strokeStyle = '#666'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(-30, -18); ctx.lineTo(18, -2); ctx.stroke();
        // Windshield glass (flat, upright)
        ctx.fillStyle = w;
        ctx.fillRect(-4, -18, 20, 14);
        // Outline
        ctx.strokeStyle = a; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-46, 14); ctx.lineTo(-46, -2); ctx.lineTo(48, -2);
        ctx.lineTo(48, 14); ctx.stroke();
        // Headlights (round, classic jeep)
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath(); ctx.arc(46, 4, 4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#888'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(46, 4, 4, 0, Math.PI * 2); ctx.stroke();
        // Front grille (7 vertical slots - iconic jeep)
        ctx.fillStyle = '#333';
        ctx.fillRect(42, -1, 5, 12);
        ctx.fillStyle = c;
        for (let i = 0; i < 4; i++) {
            ctx.fillRect(42, 0 + i * 3, 5, 1.5);
        }
        // Taillights
        ctx.fillStyle = '#FF2222';
        ctx.beginPath(); ctx.arc(-45, 4, 3, 0, Math.PI * 2); ctx.fill();
        // Spare tire on back
        ctx.fillStyle = '#333';
        ctx.beginPath(); ctx.arc(-50, 4, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#555';
        ctx.beginPath(); ctx.arc(-50, 4, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#444';
        ctx.beginPath(); ctx.arc(-50, 4, 2, 0, Math.PI * 2); ctx.fill();
        // Fender flares
        ctx.fillStyle = this._darken(c, 0.7);
        ctx.beginPath();
        ctx.arc(-34, 14, 18, Math.PI, 0); ctx.fill();
        ctx.beginPath();
        ctx.arc(34, 14, 18, Math.PI, 0); ctx.fill();
        // Bumper
        ctx.fillStyle = '#777';
        ctx.fillRect(46, 10, 4, 5);
        ctx.fillRect(-48, 10, 4, 5);
    }

    drawVan(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        const w = this.config.windowColor;
        // Wheels
        this.drawWheel(ctx, -34, 22, 14);
        this.drawWheel(ctx, 32, 22, 14);
        // Tall boxy body - extends nearly full length
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-48, 16); ctx.lineTo(44, 16);
        ctx.lineTo(44, -24); ctx.lineTo(-48, -24);
        ctx.closePath(); ctx.fill();
        // Cab section (slightly different shade at front)
        ctx.fillStyle = this._darken(c, 0.95);
        ctx.beginPath();
        ctx.moveTo(28, -24); ctx.lineTo(44, -24);
        ctx.lineTo(44, 16); ctx.lineTo(28, 16);
        ctx.closePath(); ctx.fill();
        // Outline
        ctx.strokeStyle = a; ctx.lineWidth = 1.5;
        ctx.strokeRect(-48, -24, 92, 40);
        // Cab divider line
        ctx.beginPath(); ctx.moveTo(28, -24); ctx.lineTo(28, 16); ctx.stroke();
        // Windshield (front of van)
        ctx.fillStyle = w;
        ctx.beginPath();
        ctx.moveTo(32, -22); ctx.lineTo(42, -14);
        ctx.lineTo(42, 0); ctx.lineTo(32, 0);
        ctx.closePath(); ctx.fill();
        // Side windows along top (small, evenly spaced)
        ctx.fillStyle = w; ctx.globalAlpha = 0.6;
        for (let i = 0; i < 4; i++) {
            ctx.fillRect(-42 + i * 16, -22, 12, 10);
        }
        ctx.globalAlpha = 1;
        // Sliding door track line
        ctx.strokeStyle = this._darken(c, 0.7); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(6, -24); ctx.lineTo(6, 16); ctx.stroke();
        // Sliding door handle
        ctx.fillStyle = '#888';
        ctx.fillRect(8, -4, 5, 2);
        // Rear doors (double door lines)
        ctx.strokeStyle = this._darken(c, 0.7); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-48, -4); ctx.lineTo(-44, -4); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-46, -24); ctx.lineTo(-46, 16); ctx.stroke();
        // Rear door handles
        ctx.fillStyle = '#888';
        ctx.fillRect(-47, -2, 2, 4);
        ctx.fillRect(-45, -2, 2, 4);
        // Headlights
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath(); ctx.ellipse(43, 4, 3, 5, 0, 0, Math.PI * 2); ctx.fill();
        // Taillights
        ctx.fillStyle = '#FF2222';
        ctx.beginPath(); ctx.ellipse(-47, 4, 2, 5, 0, 0, Math.PI * 2); ctx.fill();
        // Roof vent/AC unit
        ctx.fillStyle = '#999';
        ctx.fillRect(-10, -27, 20, 3);
        // Bottom trim
        ctx.fillStyle = '#444';
        ctx.fillRect(-46, 14, 88, 2);
        // Side step
        ctx.fillStyle = '#666';
        ctx.fillRect(10, 16, 16, 3);
    }

    drawWagon(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        const w = this.config.windowColor;
        // Wheels
        this.drawWheel(ctx, -36, 20, 14);
        this.drawWheel(ctx, 36, 20, 14);
        // Long, low body - extended rear
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-52, 14); ctx.lineTo(50, 14);
        ctx.lineTo(50, 0); ctx.lineTo(-52, 0);
        ctx.closePath(); ctx.fill();
        // Extended cabin (long roofline that continues flat to rear)
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-42, 0); ctx.lineTo(-38, -16);
        ctx.lineTo(22, -16); ctx.lineTo(30, 0);
        ctx.closePath(); ctx.fill();
        // Extended rear cargo roofline (the wagon part)
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-42, 0); ctx.lineTo(-38, -16);
        ctx.lineTo(-50, -16); ctx.lineTo(-50, 0);
        ctx.closePath(); ctx.fill();
        // Outline
        ctx.strokeStyle = a; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-52, 14); ctx.lineTo(-52, 0); ctx.lineTo(-50, 0);
        ctx.lineTo(-50, -16); ctx.lineTo(22, -16); ctx.lineTo(30, 0);
        ctx.lineTo(50, 0); ctx.lineTo(50, 14); ctx.stroke();
        // Windshield
        ctx.fillStyle = w;
        ctx.beginPath();
        ctx.moveTo(20, -1); ctx.lineTo(21, -14); ctx.lineTo(28, -1);
        ctx.closePath(); ctx.fill();
        // Side windows
        ctx.fillStyle = w; ctx.globalAlpha = 0.8;
        ctx.fillRect(-36, -14, 22, 12);
        ctx.globalAlpha = 1;
        // Rear cargo window (larger, the wagon hatch window)
        ctx.fillStyle = w; ctx.globalAlpha = 0.7;
        ctx.fillRect(-48, -14, 10, 12);
        ctx.globalAlpha = 1;
        // Rear hatch line
        ctx.strokeStyle = a; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-50, -16); ctx.lineTo(-50, 14); ctx.stroke();
        // Roof rack rails (two parallel lines on top)
        ctx.strokeStyle = '#888'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-48, -17); ctx.lineTo(20, -17); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-48, -19); ctx.lineTo(20, -19); ctx.stroke();
        // Roof rack cross bars
        ctx.strokeStyle = '#777'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(-36, -19); ctx.lineTo(-36, -17); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-16, -19); ctx.lineTo(-16, -17); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(4, -19); ctx.lineTo(4, -17); ctx.stroke();
        // Door lines
        ctx.strokeStyle = a; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-12, 14); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(8, 14); ctx.stroke();
        // Door handles
        ctx.fillStyle = '#888';
        ctx.fillRect(-9, 5, 5, 2);
        ctx.fillRect(11, 5, 5, 2);
        // Headlight
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath(); ctx.ellipse(49, 4, 3, 4, 0, 0, Math.PI * 2); ctx.fill();
        // Taillight (wider, wagon style)
        ctx.fillStyle = '#FF2222';
        ctx.fillRect(-52, 2, 3, 8);
        // Bottom trim
        ctx.fillStyle = '#333';
        ctx.fillRect(-50, 13, 98, 2);
    }

    drawTractor(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        // Big rear wheels, small front wheels
        this.drawWheel(ctx, -24, 18, 22);
        this.drawWheel(ctx, 34, 24, 12);
        // Engine hood (front, lower)
        ctx.fillStyle = this._darken(c, 0.85);
        ctx.beginPath();
        ctx.moveTo(14, 6); ctx.lineTo(44, 6);
        ctx.lineTo(44, 16); ctx.lineTo(14, 16);
        ctx.closePath(); ctx.fill();
        // Hood top (sloped)
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(14, 6); ctx.lineTo(18, -2);
        ctx.lineTo(42, -2); ctx.lineTo(44, 6);
        ctx.closePath(); ctx.fill();
        // Radiator grille (front)
        ctx.fillStyle = '#444';
        ctx.fillRect(42, 0, 4, 14);
        ctx.fillStyle = '#555';
        for (let i = 0; i < 4; i++) {
            ctx.fillRect(42, 1 + i * 3, 4, 1.5);
        }
        // Chassis / frame connecting engine to rear
        ctx.fillStyle = '#555';
        ctx.fillRect(-30, 10, 44, 6);
        // Fenders over rear wheels
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(-24, 10, 24, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = a; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(-24, 10, 24, Math.PI, 0);
        ctx.stroke();
        // Seat (high up, open air)
        ctx.fillStyle = '#333';
        ctx.fillRect(-8, -8, 14, 8);
        // Seat back
        ctx.fillStyle = '#222';
        ctx.fillRect(-8, -18, 14, 12);
        // Seat cushion
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(-6, -6, 10, 4);
        // Steering wheel
        ctx.strokeStyle = '#333'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(14, -4, 5, 0, Math.PI * 2); ctx.stroke();
        // Steering column
        ctx.strokeStyle = '#555'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(14, 1); ctx.lineTo(14, -4); ctx.stroke();
        // Exhaust stack (tall vertical pipe)
        ctx.fillStyle = '#666';
        ctx.fillRect(20, -32, 4, 30);
        // Exhaust cap
        ctx.fillStyle = '#555';
        ctx.fillRect(18, -34, 8, 3);
        // Exhaust smoke puff
        ctx.fillStyle = 'rgba(150,150,150,0.3)';
        ctx.beginPath(); ctx.arc(22, -38, 4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(20, -42, 3, 0, Math.PI * 2); ctx.fill();
        // Headlights
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath(); ctx.arc(45, 4, 3, 0, Math.PI * 2); ctx.fill();
        // Taillights
        ctx.fillStyle = '#FF2222';
        ctx.beginPath(); ctx.arc(-44, 4, 2, 0, Math.PI * 2); ctx.fill();
        // Hitch at rear
        ctx.fillStyle = '#666';
        ctx.beginPath(); ctx.arc(-48, 14, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#555';
        ctx.beginPath(); ctx.arc(-48, 14, 2, 0, Math.PI * 2); ctx.fill();
        // Outline for hood
        ctx.strokeStyle = a; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(14, 16); ctx.lineTo(14, 6); ctx.lineTo(18, -2);
        ctx.lineTo(42, -2); ctx.lineTo(44, 6); ctx.lineTo(44, 16);
        ctx.stroke();
    }

    drawGolfCart(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        const w = this.config.windowColor;
        // Tiny wheels
        this.drawWheel(ctx, -20, 16, 9);
        this.drawWheel(ctx, 20, 16, 9);
        // Small flat base/chassis
        ctx.fillStyle = '#444';
        ctx.fillRect(-28, 10, 56, 4);
        // Body (small, 2/3 sedan size)
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-26, 10); ctx.lineTo(28, 10);
        ctx.lineTo(28, 2); ctx.lineTo(-26, 2);
        ctx.closePath(); ctx.fill();
        // Flat roof with support pillars (open sides - no doors)
        ctx.fillStyle = this._darken(c, 0.85);
        ctx.fillRect(-20, -18, 40, 3);
        // Front pillar
        ctx.fillStyle = '#666'; ctx.strokeStyle = '#666'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(16, 2); ctx.lineTo(18, -18); ctx.stroke();
        // Rear pillar
        ctx.beginPath(); ctx.moveTo(-16, 2); ctx.lineTo(-18, -18); ctx.stroke();
        // Roof edge trim
        ctx.strokeStyle = a; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-20, -18); ctx.lineTo(20, -18); ctx.stroke();
        // Open sides visible - seat
        ctx.fillStyle = '#DDD';
        ctx.fillRect(-12, 0, 24, 8);
        // Seat back
        ctx.fillStyle = '#CCC';
        ctx.fillRect(-12, -8, 24, 10);
        // Steering wheel
        ctx.strokeStyle = '#333'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(12, -2, 4, 0, Math.PI * 2); ctx.stroke();
        // Steering column
        ctx.beginPath(); ctx.moveTo(12, 2); ctx.lineTo(12, -2); ctx.stroke();
        // Small windshield (just a piece of plastic)
        ctx.fillStyle = 'rgba(150, 200, 255, 0.3)';
        ctx.beginPath();
        ctx.moveTo(16, 2); ctx.lineTo(18, -16);
        ctx.lineTo(20, -16); ctx.lineTo(20, 2);
        ctx.closePath(); ctx.fill();
        // Front body panel
        ctx.fillStyle = c;
        ctx.fillRect(22, 2, 6, 8);
        // Headlight (small)
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath(); ctx.arc(27, 4, 2, 0, Math.PI * 2); ctx.fill();
        // Taillight (small)
        ctx.fillStyle = '#FF2222';
        ctx.beginPath(); ctx.arc(-27, 5, 2, 0, Math.PI * 2); ctx.fill();
        // Rear cargo/club area
        ctx.fillStyle = this._darken(c, 0.9);
        ctx.fillRect(-28, 2, 8, 8);
        // Outline
        ctx.strokeStyle = a; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-28, 10); ctx.lineTo(-28, 2); ctx.lineTo(28, 2);
        ctx.lineTo(28, 10); ctx.stroke();
        // Floor mat
        ctx.fillStyle = '#555';
        ctx.fillRect(-8, 8, 16, 2);
        // Golf flag (little decorative touch)
        ctx.strokeStyle = '#DD0000'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-18, -18); ctx.lineTo(-18, -28); ctx.stroke();
        ctx.fillStyle = '#DD0000';
        ctx.beginPath();
        ctx.moveTo(-18, -28); ctx.lineTo(-10, -25); ctx.lineTo(-18, -22);
        ctx.closePath(); ctx.fill();
    }

    drawArmoredTruck(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        const w = this.config.windowColor;
        // Heavy solid wheels
        this.drawWheel(ctx, -36, 22, 15);
        this.drawWheel(ctx, 36, 22, 15);
        // Heavy wide body
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-50, 16); ctx.lineTo(50, 16);
        ctx.lineTo(50, -4); ctx.lineTo(-50, -4);
        ctx.closePath(); ctx.fill();
        // Tall armored cabin
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-34, -4); ctx.lineTo(-30, -24);
        ctx.lineTo(28, -24); ctx.lineTo(34, -4);
        ctx.closePath(); ctx.fill();
        // Reinforced windshield (thick frame, small window)
        ctx.fillStyle = '#444';
        ctx.fillRect(24, -22, 12, 16);
        ctx.fillStyle = w; ctx.globalAlpha = 0.6;
        ctx.fillRect(26, -20, 8, 12);
        ctx.globalAlpha = 1;
        // Thick windshield frame bars
        ctx.strokeStyle = '#555'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(30, -20); ctx.lineTo(30, -8); ctx.stroke();
        // Side view slit windows (small, armored)
        ctx.fillStyle = w; ctx.globalAlpha = 0.5;
        ctx.fillRect(-24, -20, 8, 6);
        ctx.fillRect(-10, -20, 8, 6);
        ctx.fillRect(4, -20, 8, 6);
        ctx.globalAlpha = 1;
        // Window armor bars
        ctx.strokeStyle = '#555'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-20, -20); ctx.lineTo(-20, -14); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-6, -20); ctx.lineTo(-6, -14); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(8, -20); ctx.lineTo(8, -14); ctx.stroke();
        // Outline (thick for armored look)
        ctx.strokeStyle = this._darken(c, 0.6); ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-50, 16); ctx.lineTo(-50, -4); ctx.lineTo(-34, -4);
        ctx.lineTo(-30, -24); ctx.lineTo(28, -24); ctx.lineTo(34, -4);
        ctx.lineTo(50, -4); ctx.lineTo(50, 16); ctx.stroke();
        // Front ram bar / bull bar
        ctx.strokeStyle = '#777'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(50, -2); ctx.lineTo(56, -2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(50, 8); ctx.lineTo(56, 8); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(56, -2); ctx.lineTo(56, 8); ctx.stroke();
        // Vertical ram bar supports
        ctx.beginPath(); ctx.moveTo(53, -2); ctx.lineTo(53, 8); ctx.stroke();
        // Headlights (behind ram bar)
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath(); ctx.ellipse(49, 2, 3, 4, 0, 0, Math.PI * 2); ctx.fill();
        // Taillights
        ctx.fillStyle = '#FF2222';
        ctx.beginPath(); ctx.ellipse(-49, 2, 2, 4, 0, 0, Math.PI * 2); ctx.fill();
        // Rear door (armored, reinforced)
        ctx.strokeStyle = this._darken(c, 0.6); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(-48, -4); ctx.lineTo(-48, 16); ctx.stroke();
        // Rear door latch
        ctx.fillStyle = '#888';
        ctx.fillRect(-49, 4, 3, 4);
        // Money bag icon on side
        ctx.fillStyle = '#998866';
        ctx.beginPath(); ctx.arc(-8, 6, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#776644';
        ctx.beginPath(); ctx.arc(-8, 6, 4, 0, Math.PI * 2); ctx.fill();
        // Dollar sign
        ctx.fillStyle = '#CCBB88';
        ctx.font = 'bold 7px Arial';
        ctx.fillText('$', -10, 9);
        // Rivets along body
        ctx.fillStyle = '#888';
        for (let i = 0; i < 6; i++) {
            ctx.beginPath(); ctx.arc(-40 + i * 14, -3, 1.5, 0, Math.PI * 2); ctx.fill();
        }
        // Bottom trim (heavy)
        ctx.fillStyle = '#333';
        ctx.fillRect(-48, 14, 96, 3);
        // Roof reinforcement plate
        ctx.fillStyle = this._darken(c, 0.8);
        ctx.fillRect(-28, -26, 56, 3);
    }

    drawSchoolBus(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        const w = this.config.windowColor;
        // Wheels spread wide apart for long bus
        this.drawWheel(ctx, -46, 22, 14);
        this.drawWheel(ctx, 46, 22, 14);
        // LONG yellow body (120px wide)
        ctx.fillStyle = '#DDAA00';
        ctx.beginPath();
        ctx.moveTo(-60, 16); ctx.lineTo(60, 16);
        ctx.lineTo(60, -6); ctx.lineTo(-60, -6);
        ctx.closePath(); ctx.fill();
        // Roof section (flat top, slightly raised)
        ctx.fillStyle = '#CC9900';
        ctx.beginPath();
        ctx.moveTo(-56, -6); ctx.lineTo(-52, -22);
        ctx.lineTo(48, -22); ctx.lineTo(52, -6);
        ctx.closePath(); ctx.fill();
        // Black hood (front engine area)
        ctx.fillStyle = '#222';
        ctx.fillRect(48, -6, 12, 22);
        // Black trim at bottom (bumper strip)
        ctx.fillStyle = '#222';
        ctx.fillRect(-60, 12, 120, 4);
        // Black trim at roofline
        ctx.fillStyle = '#222';
        ctx.fillRect(-54, -22, 102, 2);
        // Outline
        ctx.strokeStyle = '#222'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-60, 16); ctx.lineTo(-60, -6); ctx.lineTo(-56, -6);
        ctx.lineTo(-52, -22); ctx.lineTo(48, -22); ctx.lineTo(52, -6);
        ctx.lineTo(60, -6); ctx.lineTo(60, 16); ctx.stroke();
        // Flat front (bus-style, vertical)
        ctx.strokeStyle = '#222'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(48, -22); ctx.lineTo(48, 16); ctx.stroke();
        // Windshield (large, flat front)
        ctx.fillStyle = w;
        ctx.fillRect(49, -18, 8, 14);
        // Windshield divider
        ctx.strokeStyle = '#222'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(53, -18); ctx.lineTo(53, -4); ctx.stroke();
        // Multiple evenly-spaced side windows
        ctx.fillStyle = w; ctx.globalAlpha = 0.8;
        const windowCount = 7;
        const windowWidth = 10;
        const windowGap = 2;
        const windowStartX = -48;
        for (let i = 0; i < windowCount; i++) {
            const wx = windowStartX + i * (windowWidth + windowGap);
            ctx.fillRect(wx, -18, windowWidth, 10);
        }
        ctx.globalAlpha = 1;
        // Window frames
        ctx.strokeStyle = '#222'; ctx.lineWidth = 0.5;
        for (let i = 0; i < windowCount; i++) {
            const wx = windowStartX + i * (windowWidth + windowGap);
            ctx.strokeRect(wx, -18, windowWidth, 10);
        }
        // STOP sign on left side (front-facing when bus faces right)
        ctx.save();
        // Stop sign arm (folded against body)
        ctx.fillStyle = '#CC0000';
        // Octagonal stop sign
        const stopX = -60;
        const stopY = -2;
        const sr = 7;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
            const angle = (i * Math.PI * 2 / 8) - Math.PI / 8;
            const px = stopX + Math.cos(angle) * sr;
            const py = stopY + Math.sin(angle) * sr;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill();
        // STOP text
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 5px Arial';
        ctx.fillText('STOP', stopX - 8, stopY + 2);
        // Stop sign arm
        ctx.strokeStyle = '#888'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(-56, -2); ctx.lineTo(-60, -2); ctx.stroke();
        ctx.restore();
        // Flashing lights on top (red)
        ctx.fillStyle = '#FF0000';
        ctx.beginPath(); ctx.arc(-40, -24, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(-34, -24, 3, 0, Math.PI * 2); ctx.fill();
        // Flashing lights on top (amber, at front)
        ctx.fillStyle = '#FFAA00';
        ctx.beginPath(); ctx.arc(38, -24, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(44, -24, 3, 0, Math.PI * 2); ctx.fill();
        // Light glow effect (alternating)
        const flashPhase = Date.now() % 1000 < 500;
        if (flashPhase) {
            ctx.globalAlpha = 0.2;
            ctx.fillStyle = '#FF0000';
            ctx.beginPath(); ctx.arc(-37, -24, 10, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = 1;
        } else {
            ctx.globalAlpha = 0.2;
            ctx.fillStyle = '#FFAA00';
            ctx.beginPath(); ctx.arc(41, -24, 10, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = 1;
        }
        // Headlights (round, bus-style)
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath(); ctx.arc(58, 0, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(58, 8, 3, 0, Math.PI * 2); ctx.fill();
        // Turn signals
        ctx.fillStyle = '#FFAA00';
        ctx.beginPath(); ctx.arc(58, -4, 2, 0, Math.PI * 2); ctx.fill();
        // Taillights
        ctx.fillStyle = '#FF2222';
        ctx.fillRect(-60, 0, 3, 6);
        ctx.fillRect(-60, 8, 3, 6);
        // Emergency exit text on back
        ctx.fillStyle = '#FF0000';
        ctx.font = 'bold 4px Arial';
        ctx.fillText('EMERGENCY', -59, -10);
        ctx.fillText('EXIT', -55, -5);
        // SCHOOL BUS text on side
        ctx.fillStyle = '#222';
        ctx.font = 'bold 7px Arial';
        ctx.fillText('SCHOOL BUS', -20, 8);
        // Door (front, behind driver)
        ctx.strokeStyle = '#222'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(36, -6); ctx.lineTo(36, 16); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(42, -6); ctx.lineTo(42, 16); ctx.stroke();
        // Door handle
        ctx.fillStyle = '#888';
        ctx.fillRect(38, 4, 2, 3);
        // Front bumper
        ctx.fillStyle = '#333';
        ctx.fillRect(56, 12, 6, 4);
        // Rear bumper
        ctx.fillStyle = '#333';
        ctx.fillRect(-62, 12, 6, 4);
        // Mirror (front)
        ctx.fillStyle = '#666';
        ctx.fillRect(56, -12, 6, 4);
        ctx.fillStyle = '#AAD4FF';
        ctx.fillRect(57, -11, 4, 2);
    }

    drawRacecar(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        const w = this.config.windowColor;
        // Wheels
        this.drawWheel(ctx, -28, 18, 12);
        this.drawWheel(ctx, 28, 18, 12);
        // Low wide body
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-40, 14); ctx.lineTo(42, 14);
        ctx.lineTo(44, 0); ctx.lineTo(40, -4);
        ctx.lineTo(-36, -4); ctx.lineTo(-42, 0);
        ctx.closePath(); ctx.fill();
        // Roof/cabin (low, raked)
        ctx.fillStyle = this._darken(c, 0.85);
        ctx.beginPath();
        ctx.moveTo(-10, -4); ctx.lineTo(-6, -18);
        ctx.lineTo(14, -20); ctx.lineTo(22, -4);
        ctx.closePath(); ctx.fill();
        // Windshield
        ctx.fillStyle = w;
        ctx.beginPath();
        ctx.moveTo(18, -4); ctx.lineTo(14, -18);
        ctx.lineTo(22, -18); ctx.lineTo(26, -4);
        ctx.closePath(); ctx.fill();
        // Rear window
        ctx.fillStyle = w; ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.moveTo(-6, -4); ctx.lineTo(-4, -16);
        ctx.lineTo(2, -16); ctx.lineTo(0, -4);
        ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1;
        // Roll cage lines visible through windows
        ctx.strokeStyle = '#888'; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-4, -4); ctx.lineTo(10, -18); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(4, -4); ctx.lineTo(18, -18); ctx.stroke();
        // Big rear spoiler
        ctx.fillStyle = a;
        ctx.fillRect(-38, -10, 4, 8);
        ctx.fillRect(-42, -12, 12, 3);
        // Front splitter
        ctx.fillStyle = '#222';
        ctx.fillRect(36, 12, 8, 3);
        // Side exhaust pipes
        ctx.fillStyle = '#888';
        ctx.fillRect(-8, 12, 14, 2);
        ctx.fillStyle = '#666';
        ctx.fillRect(-8, 14, 14, 1);
        // Racing number decal
        ctx.fillStyle = '#FFF';
        ctx.beginPath();
        ctx.arc(5, 4, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#222';
        ctx.font = 'bold 10px Arial';
        ctx.fillText('7', 2, 8);
        // Headlights
        ctx.fillStyle = '#FFFFCC';
        ctx.fillRect(42, -2, 3, 4);
        // Taillights
        ctx.fillStyle = '#FF2222';
        ctx.fillRect(-42, -2, 3, 4);
        // Outline
        ctx.strokeStyle = a; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-40, 14); ctx.lineTo(42, 14);
        ctx.lineTo(44, 0); ctx.lineTo(40, -4);
        ctx.lineTo(-36, -4); ctx.lineTo(-42, 0);
        ctx.closePath(); ctx.stroke();
    }

    drawHatchback(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        const w = this.config.windowColor;
        // Wheels
        this.drawWheel(ctx, -22, 18, 11);
        this.drawWheel(ctx, 22, 18, 11);
        // Compact rounded body
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-30, 14); ctx.lineTo(32, 14);
        ctx.lineTo(34, 2); ctx.lineTo(30, -2);
        ctx.lineTo(-28, -2); ctx.lineTo(-32, 4);
        ctx.closePath(); ctx.fill();
        // Cabin with steep rear hatch angle
        ctx.fillStyle = this._darken(c, 0.9);
        ctx.beginPath();
        ctx.moveTo(-14, -2); ctx.lineTo(-10, -16);
        ctx.lineTo(16, -18); ctx.lineTo(22, -2);
        ctx.closePath(); ctx.fill();
        // Windshield
        ctx.fillStyle = w;
        ctx.beginPath();
        ctx.moveTo(18, -2); ctx.lineTo(16, -16);
        ctx.lineTo(24, -16); ctx.lineTo(26, -2);
        ctx.closePath(); ctx.fill();
        // Side window
        ctx.fillStyle = w; ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.moveTo(-12, -2); ctx.lineTo(-8, -14);
        ctx.lineTo(14, -16); ctx.lineTo(16, -2);
        ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1;
        // Steep rear hatch
        ctx.strokeStyle = a; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-14, -2); ctx.lineTo(-10, -16); ctx.stroke();
        // Roof rails
        ctx.strokeStyle = '#888'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-8, -18); ctx.lineTo(16, -19); ctx.stroke();
        // Door line
        ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(4, -2); ctx.lineTo(4, -16); ctx.stroke();
        // Headlights (rounded)
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath(); ctx.arc(33, 2, 3, 0, Math.PI * 2); ctx.fill();
        // Taillights
        ctx.fillStyle = '#FF2222';
        ctx.beginPath(); ctx.arc(-31, 2, 2.5, 0, Math.PI * 2); ctx.fill();
        // Outline
        ctx.strokeStyle = a; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-30, 14); ctx.lineTo(32, 14);
        ctx.lineTo(34, 2); ctx.lineTo(30, -2);
        ctx.lineTo(-28, -2); ctx.lineTo(-32, 4);
        ctx.closePath(); ctx.stroke();
        // Bumper
        ctx.fillStyle = '#333';
        ctx.fillRect(32, 10, 3, 4);
        ctx.fillRect(-32, 10, 3, 4);
    }

    drawCoupe(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        const w = this.config.windowColor;
        // Wheels
        this.drawWheel(ctx, -26, 18, 12);
        this.drawWheel(ctx, 26, 18, 12);
        // 2-door sleek profile — long hood, short rear
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-34, 14); ctx.lineTo(38, 14);
        ctx.lineTo(40, 0); ctx.lineTo(36, -4);
        ctx.lineTo(-32, -4); ctx.lineTo(-36, 2);
        ctx.closePath(); ctx.fill();
        // Sloped roofline cabin
        ctx.fillStyle = this._darken(c, 0.88);
        ctx.beginPath();
        ctx.moveTo(-8, -4); ctx.lineTo(-4, -20);
        ctx.lineTo(18, -22); ctx.lineTo(28, -4);
        ctx.closePath(); ctx.fill();
        // Windshield (long, raked)
        ctx.fillStyle = w;
        ctx.beginPath();
        ctx.moveTo(24, -4); ctx.lineTo(18, -20);
        ctx.lineTo(26, -20); ctx.lineTo(32, -4);
        ctx.closePath(); ctx.fill();
        // Rear quarter window (small)
        ctx.fillStyle = w; ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.moveTo(-6, -4); ctx.lineTo(-2, -18);
        ctx.lineTo(4, -18); ctx.lineTo(2, -4);
        ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1;
        // Sport mirrors
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.ellipse(30, -8, 3, 2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#88BBFF';
        ctx.beginPath(); ctx.ellipse(30, -8, 2, 1.5, 0, 0, Math.PI * 2); ctx.fill();
        // Headlights (aggressive, angular)
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath();
        ctx.moveTo(38, -2); ctx.lineTo(40, 0); ctx.lineTo(40, 4);
        ctx.lineTo(38, 4); ctx.closePath(); ctx.fill();
        // Taillights
        ctx.fillStyle = '#FF2222';
        ctx.fillRect(-36, -2, 3, 5);
        // Outline
        ctx.strokeStyle = a; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-34, 14); ctx.lineTo(38, 14);
        ctx.lineTo(40, 0); ctx.lineTo(36, -4);
        ctx.lineTo(-32, -4); ctx.lineTo(-36, 2);
        ctx.closePath(); ctx.stroke();
    }

    drawRoadster(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        const w = this.config.windowColor;
        // Wheels
        this.drawWheel(ctx, -26, 18, 12);
        this.drawWheel(ctx, 26, 18, 12);
        // Very low, open-top body
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-36, 12); ctx.lineTo(38, 12);
        ctx.quadraticCurveTo(42, 8, 42, 2);
        ctx.lineTo(38, -2); ctx.lineTo(-34, -2);
        ctx.quadraticCurveTo(-38, 2, -38, 6);
        ctx.closePath(); ctx.fill();
        // No roof — open cockpit area
        ctx.fillStyle = '#222';
        ctx.beginPath();
        ctx.moveTo(-8, -2); ctx.lineTo(-4, -6);
        ctx.lineTo(14, -6); ctx.lineTo(18, -2);
        ctx.closePath(); ctx.fill();
        // Small windscreen
        ctx.fillStyle = 'rgba(150, 200, 255, 0.5)';
        ctx.strokeStyle = '#888'; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(16, -2); ctx.lineTo(18, -12); ctx.lineTo(22, -12);
        ctx.lineTo(22, -2);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Prominent front grille
        ctx.fillStyle = '#333';
        ctx.fillRect(38, 0, 5, 10);
        ctx.strokeStyle = '#666'; ctx.lineWidth = 0.5;
        for (let i = 0; i < 5; i++) {
            ctx.beginPath();
            ctx.moveTo(38, 1 + i * 2); ctx.lineTo(43, 1 + i * 2); ctx.stroke();
        }
        // Curved body lines (side crease)
        ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-34, 4); ctx.quadraticCurveTo(0, 0, 38, 4);
        ctx.stroke();
        // Headlights (round)
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath(); ctx.arc(40, 2, 3, 0, Math.PI * 2); ctx.fill();
        // Taillights (round)
        ctx.fillStyle = '#FF2222';
        ctx.beginPath(); ctx.arc(-37, 4, 2.5, 0, Math.PI * 2); ctx.fill();
        // Outline
        ctx.strokeStyle = a; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-36, 12); ctx.lineTo(38, 12);
        ctx.quadraticCurveTo(42, 8, 42, 2);
        ctx.lineTo(38, -2); ctx.lineTo(-34, -2);
        ctx.quadraticCurveTo(-38, 2, -38, 6);
        ctx.closePath(); ctx.stroke();
        // Side vent
        ctx.fillStyle = '#222';
        ctx.fillRect(24, 2, 8, 4);
        ctx.strokeStyle = '#444'; ctx.lineWidth = 0.5;
        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(25 + i * 2.5, 2); ctx.lineTo(25 + i * 2.5, 6); ctx.stroke();
        }
    }

    drawSUV2(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        const w = this.config.windowColor;
        // Wheels (large)
        this.drawWheel(ctx, -26, 20, 14);
        this.drawWheel(ctx, 26, 20, 14);
        // Boxy modern SUV shape
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-38, 16); ctx.lineTo(38, 16);
        ctx.lineTo(40, -2); ctx.lineTo(-36, -2);
        ctx.closePath(); ctx.fill();
        // Tall cabin
        ctx.fillStyle = this._darken(c, 0.9);
        ctx.beginPath();
        ctx.moveTo(-20, -2); ctx.lineTo(-18, -24);
        ctx.lineTo(20, -24); ctx.lineTo(24, -2);
        ctx.closePath(); ctx.fill();
        // Windshield
        ctx.fillStyle = w;
        ctx.beginPath();
        ctx.moveTo(20, -2); ctx.lineTo(20, -22);
        ctx.lineTo(28, -22); ctx.lineTo(30, -2);
        ctx.closePath(); ctx.fill();
        // Side windows
        ctx.fillStyle = w; ctx.globalAlpha = 0.7;
        ctx.fillRect(-16, -20, 16, 14);
        ctx.fillRect(2, -20, 16, 14);
        ctx.globalAlpha = 1;
        // Window divider
        ctx.strokeStyle = '#333'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(2, -20); ctx.lineTo(2, -6); ctx.stroke();
        // Blacked-out trim (pillar)
        ctx.fillStyle = '#111';
        ctx.fillRect(-18, -24, 2, 22);
        ctx.fillRect(20, -24, 2, 22);
        // Bull bar (front)
        ctx.strokeStyle = '#888'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(38, 14); ctx.lineTo(42, 8); ctx.lineTo(42, -4);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(40, 4); ctx.lineTo(44, 4); ctx.stroke();
        // Side steps
        ctx.fillStyle = '#555';
        ctx.fillRect(-20, 14, 40, 3);
        // Roof rack
        ctx.strokeStyle = '#777'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(-16, -26); ctx.lineTo(18, -26); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-12, -26); ctx.lineTo(-12, -24); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(14, -26); ctx.lineTo(14, -24); ctx.stroke();
        // Headlights
        ctx.fillStyle = '#FFFFCC';
        ctx.fillRect(38, -1, 3, 5);
        // Taillights
        ctx.fillStyle = '#FF2222';
        ctx.fillRect(-38, -1, 3, 5);
        // Outline
        ctx.strokeStyle = a; ctx.lineWidth = 1.5;
        ctx.strokeRect(-38, -2, 78, 18);
    }

    drawF1Car(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        // Open-wheel formula car — wheels are exposed
        // Rear wheels
        ctx.fillStyle = '#1A1A1A';
        ctx.fillRect(-32, 12, 10, 14);
        ctx.fillStyle = '#333';
        ctx.fillRect(-31, 13, 8, 12);
        // Front wheels
        ctx.fillRect(26, 12, 10, 14);
        ctx.fillStyle = '#333';
        ctx.fillRect(27, 13, 8, 12);
        // Long nose cone body
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-26, 14); ctx.lineTo(-26, 8);
        ctx.lineTo(-22, 4); ctx.lineTo(40, 4);
        ctx.lineTo(44, 10); ctx.lineTo(44, 16);
        ctx.lineTo(40, 18); ctx.lineTo(-22, 18);
        ctx.closePath(); ctx.fill();
        // Side pods
        ctx.fillStyle = this._darken(c, 0.85);
        ctx.beginPath();
        ctx.moveTo(-10, 4); ctx.lineTo(-10, 0);
        ctx.lineTo(10, -2); ctx.lineTo(20, 4);
        ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-10, 18); ctx.lineTo(-10, 22);
        ctx.lineTo(10, 24); ctx.lineTo(20, 18);
        ctx.closePath(); ctx.fill();
        // Cockpit halo (titanium safety bar)
        ctx.strokeStyle = '#999'; ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(4, 8); ctx.lineTo(2, -2);
        ctx.quadraticCurveTo(6, -6, 10, -2);
        ctx.lineTo(8, 8);
        ctx.stroke();
        // Cockpit opening
        ctx.fillStyle = '#222';
        ctx.beginPath();
        ctx.moveTo(0, 6); ctx.lineTo(2, 0);
        ctx.lineTo(10, 0); ctx.lineTo(12, 6);
        ctx.closePath(); ctx.fill();
        // Driver helmet visible
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.arc(6, 3, 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#333';
        ctx.beginPath(); ctx.arc(7, 3, 2, -0.5, 0.5); ctx.fill();
        // Front wing
        ctx.fillStyle = a;
        ctx.fillRect(38, 4, 8, 2);
        ctx.fillRect(38, 16, 8, 2);
        ctx.fillRect(44, 2, 3, 18);
        // Rear wing
        ctx.fillStyle = a;
        ctx.fillRect(-30, 6, 3, 10);
        ctx.fillRect(-34, 4, 8, 2);
        ctx.fillRect(-34, 16, 8, 2);
        // Nose cone tip
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(40, 8); ctx.lineTo(48, 11);
        ctx.lineTo(40, 14); ctx.closePath(); ctx.fill();
        // Outline
        ctx.strokeStyle = a; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-26, 14); ctx.lineTo(-26, 8);
        ctx.lineTo(-22, 4); ctx.lineTo(40, 4);
        ctx.lineTo(44, 10); ctx.lineTo(44, 16);
        ctx.lineTo(40, 18); ctx.lineTo(-22, 18);
        ctx.closePath(); ctx.stroke();
    }

    drawDriftcar(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        const w = this.config.windowColor;
        // Wheels (wider stance)
        this.drawWheel(ctx, -28, 18, 12);
        this.drawWheel(ctx, 28, 18, 12);
        // Wide-body sedan shape with extended fenders
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-38, 14); ctx.lineTo(40, 14);
        ctx.lineTo(42, 0); ctx.lineTo(38, -4);
        ctx.lineTo(-34, -4); ctx.lineTo(-40, 2);
        ctx.closePath(); ctx.fill();
        // Extended front fender (wide body kit)
        ctx.fillStyle = this._darken(c, 0.8);
        ctx.beginPath();
        ctx.moveTo(20, 14); ctx.quadraticCurveTo(24, 18, 38, 18);
        ctx.lineTo(40, 14); ctx.closePath(); ctx.fill();
        // Extended rear fender
        ctx.beginPath();
        ctx.moveTo(-20, 14); ctx.quadraticCurveTo(-24, 18, -38, 18);
        ctx.lineTo(-40, 14); ctx.closePath(); ctx.fill();
        // Cabin
        ctx.fillStyle = this._darken(c, 0.9);
        ctx.beginPath();
        ctx.moveTo(-12, -4); ctx.lineTo(-8, -20);
        ctx.lineTo(16, -22); ctx.lineTo(24, -4);
        ctx.closePath(); ctx.fill();
        // Windshield
        ctx.fillStyle = w;
        ctx.beginPath();
        ctx.moveTo(20, -4); ctx.lineTo(16, -20);
        ctx.lineTo(24, -20); ctx.lineTo(28, -4);
        ctx.closePath(); ctx.fill();
        // Massive rear spoiler
        ctx.fillStyle = a;
        ctx.fillRect(-36, -8, 4, 6);
        ctx.fillRect(-32, -8, 4, 6);
        ctx.fillRect(-38, -12, 12, 3);
        // Spoiler endplates
        ctx.fillStyle = '#333';
        ctx.fillRect(-38, -12, 2, 12);
        ctx.fillRect(-28, -12, 2, 12);
        // Front splitter
        ctx.fillStyle = '#222';
        ctx.fillRect(36, 12, 6, 3);
        // Tow hook (front)
        ctx.fillStyle = '#FF6600';
        ctx.beginPath(); ctx.arc(42, 6, 2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#FF6600'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(42, 6, 3.5, 0, Math.PI * 2); ctx.stroke();
        // Headlights
        ctx.fillStyle = '#FFFFCC';
        ctx.fillRect(40, -2, 3, 4);
        // Taillights
        ctx.fillStyle = '#FF2222';
        ctx.fillRect(-40, -2, 3, 4);
        // Side exhaust
        ctx.fillStyle = '#777';
        ctx.fillRect(-12, 12, 10, 2);
        // Outline
        ctx.strokeStyle = a; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-38, 14); ctx.lineTo(40, 14);
        ctx.lineTo(42, 0); ctx.lineTo(38, -4);
        ctx.lineTo(-34, -4); ctx.lineTo(-40, 2);
        ctx.closePath(); ctx.stroke();
    }

    drawHotrod(ctx) {
        const c = this.config.bodyColor;
        const a = this.config.accentColor;
        const w = this.config.windowColor;
        // Rear wheels (large)
        this.drawWheel(ctx, -26, 20, 14);
        // Front wheels (smaller, exposed)
        this.drawWheel(ctx, 30, 18, 10);
        // Chopped body — low roof
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-34, 16); ctx.lineTo(24, 14);
        ctx.lineTo(26, 0); ctx.lineTo(22, -2);
        ctx.lineTo(-30, -2); ctx.lineTo(-36, 4);
        ctx.closePath(); ctx.fill();
        // Chopped roof (very low)
        ctx.fillStyle = this._darken(c, 0.85);
        ctx.beginPath();
        ctx.moveTo(-10, -2); ctx.lineTo(-8, -12);
        ctx.lineTo(10, -14); ctx.lineTo(16, -2);
        ctx.closePath(); ctx.fill();
        // Windshield (tiny, chopped)
        ctx.fillStyle = w;
        ctx.beginPath();
        ctx.moveTo(12, -2); ctx.lineTo(10, -12);
        ctx.lineTo(16, -12); ctx.lineTo(18, -2);
        ctx.closePath(); ctx.fill();
        // Exposed engine with supercharger/blower sticking up
        ctx.fillStyle = '#555';
        ctx.fillRect(26, -4, 14, 16);
        // Engine block detail
        ctx.fillStyle = '#444';
        ctx.fillRect(28, -2, 10, 12);
        // Supercharger blower (sticking above hood)
        ctx.fillStyle = '#777';
        ctx.fillRect(30, -14, 6, 12);
        // Blower scoop
        ctx.fillStyle = '#333';
        ctx.fillRect(29, -16, 8, 3);
        // Blower intake fins
        ctx.strokeStyle = '#555'; ctx.lineWidth = 1;
        for (let i = 0; i < 4; i++) {
            ctx.beginPath();
            ctx.moveTo(30, -12 + i * 3); ctx.lineTo(36, -12 + i * 3); ctx.stroke();
        }
        // Headers/chrome pipes (side-exit exhaust)
        ctx.strokeStyle = '#CCCCCC'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(30, 6); ctx.quadraticCurveTo(26, 8, 20, 12);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(30, 10); ctx.quadraticCurveTo(26, 12, 18, 14);
        ctx.stroke();
        // Flames on fenders
        ctx.fillStyle = '#FF4400';
        ctx.beginPath();
        ctx.moveTo(18, 2); ctx.lineTo(8, 0);
        ctx.quadraticCurveTo(12, 4, 8, 6);
        ctx.lineTo(18, 4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#FFAA00';
        ctx.beginPath();
        ctx.moveTo(18, 2); ctx.lineTo(12, 1);
        ctx.quadraticCurveTo(14, 3, 12, 5);
        ctx.lineTo(18, 4); ctx.closePath(); ctx.fill();
        // Headlights (round, exposed)
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath(); ctx.arc(40, 4, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(40, 10, 3, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#888'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(40, 4, 3, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(40, 10, 3, 0, Math.PI * 2); ctx.stroke();
        // Taillights
        ctx.fillStyle = '#FF2222';
        ctx.beginPath(); ctx.arc(-35, 6, 2.5, 0, Math.PI * 2); ctx.fill();
        // Outline
        ctx.strokeStyle = a; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-34, 16); ctx.lineTo(24, 14);
        ctx.lineTo(26, 0); ctx.lineTo(22, -2);
        ctx.lineTo(-30, -2); ctx.lineTo(-36, 4);
        ctx.closePath(); ctx.stroke();
    }
}
