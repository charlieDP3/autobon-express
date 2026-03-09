class CyborgSystem {
    constructor(difficulty) {
        this.zombies = []; // named "zombies" so GunSystem works unchanged
        this.nextSpawnX = 600;
        this.idCounter = 0;
        this.killCount = 0;
        this.round = 1;
        this.roundKills = 0;
        this.killsPerRound = 20;
        this.bossActive = false;
        this.activeBoss = null;
        this.roundTransition = 0;
        this.difficulty = (typeof DIFFICULTY_SETTINGS !== 'undefined' && DIFFICULTY_SETTINGS[difficulty]) ? DIFFICULTY_SETTINGS[difficulty] : { speedMult: 1, hpMult: 1, spawnMult: 1, roundScale: 0.03 };
    }

    reset(bikeX) {
        this.zombies = [];
        this.nextSpawnX = (bikeX || 0) + 600;
        this.killCount = 0;
        this.round = 1;
        this.roundKills = 0;
        this.bossActive = false;
        this.activeBoss = null;
        this.roundTransition = 0;
    }

    update(bike, camera, dt) {
        if (this.roundTransition > 0) {
            this.roundTransition -= dt;
            this.updateCyborgs(dt);
            this.zombies = this.zombies.filter(z =>
                z.x > bike.x - 400 && !(z.state === 'dying' && z.deathTimer <= 0)
            );
            return this.checkBikeCollision(bike);
        }

        if (this.roundKills >= this.killsPerRound && !this.bossActive) {
            this.round++;
            this.roundKills = 0;

            if (this.round % 5 === 0) {
                this.spawnBoss(bike.x + 800);
                this.bossActive = true;
            } else {
                this.roundTransition = 2.0;
            }
        }

        while (this.nextSpawnX < bike.x + ZOMBIE_SPAWN_DISTANCE) {
            this.spawnCyborg(this.nextSpawnX);
            const gap = ZOMBIE_MIN_GAP + Math.random() * (ZOMBIE_MAX_GAP - ZOMBIE_MIN_GAP);
            this.nextSpawnX += gap * this.difficulty.spawnMult;
        }

        this.updateCyborgs(dt);

        if (this.bossActive) {
            const bossAlive = this.zombies.some(z => z.isBoss && z.state === 'walking');
            if (!bossAlive) {
                this.bossActive = false;
                this.activeBoss = null;
                this.killsPerRound += 5; // 5 more enemies per round after each boss
                this.roundTransition = 3.0;
            }
        }

        // Boss stomp ability → camera shake
        for (const z of this.zombies) {
            if (z.isBoss && z.stompTriggered) {
                z.stompTriggered = false;
                this.lastStomp = true;
            }
        }

        this.zombies = this.zombies.filter(z =>
            z.x > bike.x - 400 && !(z.state === 'dying' && z.deathTimer <= 0)
        );

        return this.checkBikeCollision(bike);
    }

    updateCyborgs(dt) {
        for (const z of this.zombies) {
            // Freeze effect
            if (z.frozen) {
                z.frozenTimer -= dt;
                if (z.frozenTimer <= 0) {
                    z.frozen = false;
                    z.frozenTimer = 0;
                }
                z.hitFlash = Math.max(0, z.hitFlash - dt * 5);
                continue;
            }

            if (z.state === 'walking') {
                // Boss ability logic
                if (z.isBoss && z.ability) {
                    z.abilityTimer += dt;
                    this._updateBossAbility(z, dt);
                }

                let moveSpeed = z.speed;
                if (z.enraged && z.hp < z.maxHp * 0.5) {
                    moveSpeed *= 1.5;
                }
                z.x -= moveSpeed * dt;
                z.animTimer += dt;
                z.hitFlash = Math.max(0, z.hitFlash - dt * 5);
            } else if (z.state === 'dying') {
                z.deathTimer -= dt;
                z.x -= z.speed * 0.3 * dt;
            }
        }
    }

    _updateBossAbility(z, dt) {
        switch (z.ability) {
            case 'charge':
                if (z.abilityTimer % 7.5 < 1.5) {
                    z.speed = z.baseSpeed * 3;
                } else {
                    z.speed = z.baseSpeed;
                }
                break;
            case 'summon':
                if (!z.summoned && z.hp < z.maxHp * 0.5) {
                    z.summoned = true;
                    for (let i = 0; i < 3; i++) {
                        this.spawnCyborg(z.x + 40 + i * 30);
                    }
                }
                break;
            case 'shield':
                if (!z.shieldActive && z.abilityTimer > 0 && Math.floor(z.abilityTimer) % 8 === 0 && z.abilityTimer - dt < Math.floor(z.abilityTimer)) {
                    z.shieldActive = true;
                }
                break;
            case 'enrage':
                const hpPct = z.hp / z.maxHp;
                z.speed = z.baseSpeed * (1 + (1 - hpPct) * 2);
                z.enraged = hpPct < 0.75;
                break;
            case 'regenerate':
                if (Math.floor(z.abilityTimer) % 3 === 0 && z.abilityTimer - dt < Math.floor(z.abilityTimer) && z.hp < z.maxHp) {
                    z.hp = Math.min(z.maxHp, z.hp + 1);
                }
                break;
            case 'stomp':
                if (Math.floor(z.abilityTimer) % 5 === 0 && z.abilityTimer - dt < Math.floor(z.abilityTimer)) {
                    z.stompTriggered = true;
                }
                break;
        }
    }

    applyDamage(z, damage) {
        if (z.shieldActive) {
            z.shieldActive = false;
            z.hitFlash = 1;
            return false;
        }
        let actualDamage = damage;
        if (z.armored) {
            actualDamage = Math.max(1, damage - 1);
        }
        z.hp -= actualDamage;
        z.hitFlash = 1;
        if (z.hp <= 0) {
            z.state = 'dying';
            z.deathTimer = 0.3;
            this.killCount++;
            return true;
        }
        return false;
    }

    spawnCyborg(x) {
        const typeKeys = Object.keys(CYBORG_TYPES);
        const type = typeKeys[Math.floor(Math.random() * typeKeys.length)];
        this._createCyborg(x, type, false);

        // nano_swarm spawns in clusters
        if (type === 'nano_swarm') {
            const clusterSize = 2 + Math.floor(Math.random() * 3);
            for (let i = 0; i < clusterSize; i++) {
                this._createCyborg(x + (i + 1) * 20, 'nano_swarm', false);
            }
        }
    }

    spawnBoss(x) {
        const bossKeys = Object.keys(CYBORG_BOSS_TYPES);
        const bossKey = bossKeys[Math.floor(Math.random() * bossKeys.length)];
        const bossDef = CYBORG_BOSS_TYPES[bossKey];

        const bossHp = Math.ceil((25 + this.round * 5) * this.difficulty.hpMult);
        const boss = {
            id: this.idCounter++,
            type: bossKey,
            isBoss: true,
            bossType: bossDef,
            x: x,
            hp: bossHp,
            maxHp: bossHp,
            width: 60,
            height: 80,
            speed: (22 + Math.min(this.round, 20)) * this.difficulty.speedMult,
            baseSpeed: (22 + Math.min(this.round, 20)) * this.difficulty.speedMult,
            animTimer: 0,
            hitFlash: 0,
            state: 'walking',
            deathTimer: 0,
            ability: bossDef.ability,
            abilityTimer: 0,
            shieldActive: bossDef.ability === 'shield',
            summoned: false,
            armored: false,
            enraged: false,
        };
        this.zombies.push(boss);
        this.activeBoss = boss;
    }

    _createCyborg(x, type, isBoss) {
        const def = CYBORG_TYPES[type];
        if (!def) return;

        const baseHp = Math.ceil(def.hp * this.difficulty.hpMult);
        const baseSpeed = def.speed * this.difficulty.speedMult;

        const z = {
            id: this.idCounter++,
            type: type,
            isBoss: isBoss || false,
            x: x,
            hp: baseHp,
            maxHp: baseHp,
            width: def.width,
            height: def.height,
            speed: baseSpeed * (0.8 + Math.random() * 0.4),
            animTimer: Math.random() * 6,
            hitFlash: 0,
            state: 'walking',
            deathTimer: 0,
            armored: def.armored || false,
            enraged: def.enraged || false,
            shield: def.shield || false,
            shieldActive: def.shield || false,
            explodeRadius: def.explodeRadius || 0,
        };

        if (this.round > 1) {
            z.speed *= 1 + (this.round - 1) * this.difficulty.roundScale;
        }

        this.zombies.push(z);
    }

    checkBikeCollision(bike) {
        const bikeLeft = bike.x - BIKE_HITBOX_W / 2;
        const bikeRight = bike.x + BIKE_HITBOX_W / 2;
        const bikeBottom = bike.worldY;

        for (const z of this.zombies) {
            if (z.state !== 'walking') continue;
            const zLeft = z.x - z.width / 2;
            const zRight = z.x + z.width / 2;

            if (bikeRight > zLeft && bikeLeft < zRight) {
                if (bikeBottom >= z.height) {
                    z.state = 'dying';
                    z.deathTimer = 0.3;
                    this.killCount++;
                    this.roundKills++;
                    return 'cleared';
                }
                if (bikeBottom < z.height) {
                    return 'hit';
                }
            }
        }
        return null;
    }

    onKill() {
        this.roundKills++;
    }

    draw(ctx, camera) {
        for (const z of this.zombies) {
            const sx = camera.worldToScreenX(z.x);
            if (sx < -60 || sx > CANVAS_WIDTH + 60) continue;

            const baseY = GROUND_SCREEN_Y;
            const alpha = z.state === 'dying'
                ? Math.max(0, z.deathTimer / 0.3)
                : 1;

            ctx.save();
            ctx.globalAlpha = alpha;

            if (z.state === 'dying') {
                const scale = Math.max(0.3, z.deathTimer / 0.3);
                ctx.translate(sx, baseY);
                ctx.scale(scale, scale);
                ctx.translate(-sx, -baseY);
            }

            if (z.isBoss) {
                this.drawBoss(ctx, sx, baseY, z);
            } else {
                this.drawCyborgGeneric(ctx, sx, baseY, z);
            }

            // Attribute visual effects
            if (z.shieldActive) {
                ctx.globalAlpha = 0.25 + Math.sin(z.animTimer * 4) * 0.1;
                ctx.strokeStyle = '#00FFFF';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(sx, baseY - z.height * 0.5, Math.max(z.width, z.height) * 0.55, 0, Math.PI * 2);
                ctx.stroke();
                ctx.globalAlpha = alpha;
            }
            if (z.enraged && z.hp < z.maxHp * 0.5) {
                ctx.globalAlpha = 0.2 + Math.sin(z.animTimer * 6) * 0.1;
                ctx.fillStyle = '#FF4400';
                ctx.beginPath();
                ctx.arc(sx, baseY - z.height * 0.5, z.width * 0.6, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = alpha;
            }
            if (z.armored) {
                ctx.globalAlpha = 0.15;
                ctx.fillStyle = '#88AACC';
                ctx.fillRect(sx - z.width / 2, baseY - z.height, z.width, z.height);
                ctx.globalAlpha = alpha;
            }

            // Frozen overlay
            if (z.frozen) {
                ctx.globalAlpha = 0.4;
                ctx.fillStyle = '#88DDFF';
                ctx.fillRect(sx - z.width / 2, baseY - z.height, z.width, z.height);
            }

            if (z.hitFlash > 0) {
                ctx.globalAlpha = z.hitFlash * 0.6;
                ctx.fillStyle = '#00FFFF';
                ctx.fillRect(sx - z.width / 2, baseY - z.height, z.width, z.height);
            }

            ctx.restore();
        }
    }

    drawCyborgGeneric(ctx, sx, baseY, z) {
        const def = CYBORG_TYPES[z.type];
        if (!def) return;

        const w = z.width;
        const h = z.height;
        const bob = Math.sin(z.animTimer * 4) * 2;
        const isCrawling = h < 25;
        const isTiny = w < 16;
        const isHuge = h > 58;

        if (isCrawling) {
            this.drawCrawlingBot(ctx, sx, baseY, z, def);
        } else if (isTiny) {
            this.drawTinyBot(ctx, sx, baseY, z, def);
        } else if (isHuge) {
            this.drawHugeBot(ctx, sx, baseY, z, def);
        } else {
            this.drawStandardBot(ctx, sx, baseY, z, def);
        }

        // HP bar for multi-HP enemies
        if (z.maxHp > 1 && z.hp < z.maxHp) {
            const barW = Math.max(20, w);
            const hpPct = z.hp / z.maxHp;
            ctx.fillStyle = '#333333';
            ctx.fillRect(sx - barW / 2, baseY - h - 10, barW, 4);
            ctx.fillStyle = hpPct > 0.5 ? '#00FFFF' : '#FF4444';
            ctx.fillRect(sx - barW / 2, baseY - h - 10, barW * hpPct, 4);
        }

        // Electric arcs for EMP/hazard types
        if (z.type === 'empbot' || z.type === 'hazard_bot' || z.type === 'plasma_core' || z.type === 'plasma_bot') {
            ctx.strokeStyle = '#00FFFF';
            ctx.lineWidth = 1;
            ctx.globalAlpha = 0.4 + Math.sin(z.animTimer * 10) * 0.3;
            for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                ctx.moveTo(sx + Math.sin(z.animTimer * 5 + i) * w * 0.4, baseY - h * 0.3 - i * 5);
                ctx.lineTo(sx + Math.sin(z.animTimer * 7 + i) * w * 0.5, baseY - h * 0.5 - i * 5);
                ctx.stroke();
            }
            ctx.globalAlpha = 1;
        }

        // Glowing eye scan line
        const scanX = sx + Math.sin(z.animTimer * 3) * w * 0.15;
        ctx.fillStyle = def.headColor;
        ctx.globalAlpha = 0.3;
        ctx.fillRect(scanX - 1, baseY - h * 0.95, 2, h * 0.08);
        ctx.globalAlpha = 1;
    }

    drawStandardBot(ctx, sx, baseY, z, def) {
        const bob = Math.sin(z.animTimer * 4) * 2;
        const legSwing = Math.sin(z.animTimer * 4) * 8;
        const h = z.height;
        const w = z.width;

        // Mechanical legs (angular)
        ctx.strokeStyle = def.bodyColor;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(sx - 4, baseY - h * 0.36);
        ctx.lineTo(sx - 6, baseY - h * 0.18);
        ctx.lineTo(sx - 4 - legSwing, baseY);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx + 4, baseY - h * 0.36);
        ctx.lineTo(sx + 6, baseY - h * 0.18);
        ctx.lineTo(sx + 4 + legSwing, baseY);
        ctx.stroke();

        // Angular body (robotic torso)
        ctx.fillStyle = def.bodyColor;
        ctx.beginPath();
        ctx.moveTo(sx - w * 0.35, baseY - h * 0.76 + bob);
        ctx.lineTo(sx + w * 0.35, baseY - h * 0.76 + bob);
        ctx.lineTo(sx + w * 0.3, baseY - h * 0.32);
        ctx.lineTo(sx - w * 0.3, baseY - h * 0.32);
        ctx.closePath();
        ctx.fill();

        // Panel lines
        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(sx, baseY - h * 0.76 + bob);
        ctx.lineTo(sx, baseY - h * 0.32);
        ctx.stroke();

        // Arms
        ctx.strokeStyle = def.bodyColor;
        ctx.lineWidth = 3;
        const armSwing = Math.sin(z.animTimer * 3) * 5;
        ctx.beginPath();
        ctx.moveTo(sx - w * 0.35, baseY - h * 0.68 + bob);
        ctx.lineTo(sx - w * 0.6, baseY - h * 0.5);
        ctx.lineTo(sx - w * 0.8, baseY - h * 0.56 + armSwing);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx + w * 0.35, baseY - h * 0.68 + bob);
        ctx.lineTo(sx + w * 0.6, baseY - h * 0.5);
        ctx.lineTo(sx + w * 0.8, baseY - h * 0.6 - armSwing);
        ctx.stroke();

        // Head (angular, robotic)
        ctx.fillStyle = def.headColor;
        const headR = h * 0.12;
        ctx.fillRect(sx - headR, baseY - h * 0.95 + bob, headR * 2, headR * 1.5);

        // Eye (single glowing LED)
        ctx.fillStyle = '#FF0000';
        ctx.beginPath();
        ctx.arc(sx, baseY - h * 0.88 + bob, 2, 0, Math.PI * 2);
        ctx.fill();
        // Eye glow
        ctx.globalAlpha = 0.3;
        ctx.beginPath();
        ctx.arc(sx, baseY - h * 0.88 + bob, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    }

    drawCrawlingBot(ctx, sx, baseY, z, def) {
        const crawlBob = Math.sin(z.animTimer * 5) * 2;
        const w = z.width;
        const h = z.height;

        // Low angular body
        ctx.fillStyle = def.bodyColor;
        ctx.beginPath();
        ctx.moveTo(sx - w * 0.5, baseY - h * 0.3 + crawlBob);
        ctx.lineTo(sx + w * 0.5, baseY - h * 0.3 + crawlBob);
        ctx.lineTo(sx + w * 0.4, baseY - h * 0.8 + crawlBob);
        ctx.lineTo(sx - w * 0.4, baseY - h * 0.7 + crawlBob);
        ctx.closePath();
        ctx.fill();

        // Mechanical legs
        ctx.strokeStyle = def.bodyColor;
        ctx.lineWidth = 2;
        const legPhase = z.animTimer * 5;
        for (let i = 0; i < 4; i++) {
            const lx = sx - w * 0.3 + i * w * 0.2;
            const ly = baseY - h * 0.3 + crawlBob;
            const legLen = h * 0.3 + Math.sin(legPhase + i * 1.5) * 3;
            ctx.beginPath();
            ctx.moveTo(lx, ly);
            ctx.lineTo(lx + (i < 2 ? -6 : 6), baseY);
            ctx.stroke();
        }

        // Eye
        ctx.fillStyle = '#FF0000';
        ctx.beginPath();
        ctx.arc(sx - w * 0.3, baseY - h * 0.75 + crawlBob, 2, 0, Math.PI * 2);
        ctx.fill();
    }

    drawTinyBot(ctx, sx, baseY, z, def) {
        const bob = Math.sin(z.animTimer * 6) * 1.5;
        const h = z.height;

        // Small angular body
        ctx.fillStyle = def.bodyColor;
        ctx.fillRect(sx - 4, baseY - h * 0.8 + bob, 8, h * 0.5);

        // Tiny legs
        ctx.strokeStyle = def.bodyColor;
        ctx.lineWidth = 2;
        const legSwing = Math.sin(z.animTimer * 6) * 4;
        ctx.beginPath();
        ctx.moveTo(sx - 2, baseY - h * 0.3);
        ctx.lineTo(sx - 3, baseY - h * 0.15);
        ctx.lineTo(sx - 2 - legSwing, baseY);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx + 2, baseY - h * 0.3);
        ctx.lineTo(sx + 3, baseY - h * 0.15);
        ctx.lineTo(sx + 2 + legSwing, baseY);
        ctx.stroke();

        // Tiny head
        ctx.fillStyle = def.headColor;
        ctx.fillRect(sx - 3, baseY - h * 0.95 + bob, 6, 5);

        // Eye
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(sx - 1, baseY - h * 0.9 + bob, 2, 1);
    }

    drawHugeBot(ctx, sx, baseY, z, def) {
        const bob = Math.sin(z.animTimer * 3) * 1.5;
        const legSwing = Math.sin(z.animTimer * 3) * 6;
        const w = z.width;
        const h = z.height;

        // Heavy legs
        ctx.strokeStyle = def.bodyColor;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(sx - w * 0.2, baseY - h * 0.35);
        ctx.lineTo(sx - w * 0.25, baseY - h * 0.18);
        ctx.lineTo(sx - w * 0.2 - legSwing, baseY);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx + w * 0.2, baseY - h * 0.35);
        ctx.lineTo(sx + w * 0.25, baseY - h * 0.18);
        ctx.lineTo(sx + w * 0.2 + legSwing, baseY);
        ctx.stroke();

        // Armored body
        ctx.fillStyle = def.bodyColor;
        ctx.fillRect(sx - w * 0.4, baseY - h * 0.78 + bob, w * 0.8, h * 0.45);

        // Armor plates
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.fillRect(sx - w * 0.35, baseY - h * 0.75 + bob, w * 0.3, h * 0.1);
        ctx.fillRect(sx + w * 0.05, baseY - h * 0.75 + bob, w * 0.3, h * 0.1);

        // Arms
        ctx.strokeStyle = def.bodyColor;
        ctx.lineWidth = 6;
        const armSwing = Math.sin(z.animTimer * 2.5) * 4;
        ctx.beginPath();
        ctx.moveTo(sx - w * 0.4, baseY - h * 0.65 + bob);
        ctx.lineTo(sx - w * 0.55, baseY - h * 0.5);
        ctx.lineTo(sx - w * 0.65, baseY - h * 0.4 + armSwing);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx + w * 0.4, baseY - h * 0.65 + bob);
        ctx.lineTo(sx + w * 0.55, baseY - h * 0.5);
        ctx.lineTo(sx + w * 0.65, baseY - h * 0.42 - armSwing);
        ctx.stroke();

        // Angular head
        ctx.fillStyle = def.headColor;
        ctx.fillRect(sx - h * 0.1, baseY - h * 0.92 + bob, h * 0.2, h * 0.15);

        // Eyes
        ctx.fillStyle = '#FF0000';
        ctx.beginPath();
        ctx.arc(sx - 4, baseY - h * 0.87 + bob, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx + 4, baseY - h * 0.87 + bob, 2.5, 0, Math.PI * 2);
        ctx.fill();
    }

    drawBoss(ctx, sx, baseY, z) {
        const bob = Math.sin(z.animTimer * 2) * 2;
        const legSwing = Math.sin(z.animTimer * 2) * 5;
        const bt = z.bossType || { bodyColor: '#2A3A4A', headColor: '#445566', crownColor: '#00FFFF' };
        const bodyCol = bt.bodyColor;
        const headCol = bt.headColor;
        const crownCol = bt.crownColor;

        // Massive mechanical legs
        ctx.strokeStyle = bodyCol;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(sx - 12, baseY - 30);
        ctx.lineTo(sx - 15, baseY - 15);
        ctx.lineTo(sx - 12 - legSwing, baseY);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx + 12, baseY - 30);
        ctx.lineTo(sx + 15, baseY - 15);
        ctx.lineTo(sx + 12 + legSwing, baseY);
        ctx.stroke();

        // Armored body
        ctx.fillStyle = bodyCol;
        ctx.fillRect(sx - 25, baseY - 65 + bob, 50, 38);

        // Armor plates with metallic highlights
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.fillRect(sx - 22, baseY - 62 + bob, 10, 10);
        ctx.fillRect(sx + 12, baseY - 62 + bob, 10, 10);
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.fillRect(sx - 15, baseY - 50 + bob, 30, 5);

        // Panel lines
        ctx.strokeStyle = crownCol;
        ctx.globalAlpha = 0.3;
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(sx, baseY - 65 + bob);
        ctx.lineTo(sx, baseY - 27 + bob);
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Arms
        ctx.strokeStyle = bodyCol;
        ctx.lineWidth = 8;
        const armSwing = Math.sin(z.animTimer * 1.5) * 6;
        ctx.beginPath();
        ctx.moveTo(sx - 25, baseY - 55 + bob);
        ctx.lineTo(sx - 35, baseY - 45);
        ctx.lineTo(sx - 38, baseY - 35 + armSwing);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx + 25, baseY - 55 + bob);
        ctx.lineTo(sx + 35, baseY - 45);
        ctx.lineTo(sx + 38, baseY - 37 - armSwing);
        ctx.stroke();

        // Head (angular)
        ctx.fillStyle = headCol;
        ctx.fillRect(sx - 10, baseY - 78 + bob, 20, 15);

        // Eyes (boss colored)
        ctx.fillStyle = crownCol;
        ctx.beginPath();
        ctx.arc(sx - 4, baseY - 72 + bob, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx + 4, baseY - 72 + bob, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.3;
        ctx.beginPath();
        ctx.arc(sx, baseY - 72 + bob, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Antenna with boss-colored tip
        ctx.strokeStyle = headCol;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx, baseY - 78 + bob);
        ctx.lineTo(sx, baseY - 90 + bob);
        ctx.stroke();
        ctx.fillStyle = crownCol;
        ctx.beginPath();
        ctx.arc(sx, baseY - 90 + bob, 2, 0, Math.PI * 2);
        ctx.fill();

        // Ability auras
        if (z.ability === 'charge' && z.abilityTimer % 7.5 < 1.5) {
            ctx.globalAlpha = 0.3;
            ctx.fillStyle = crownCol;
            ctx.beginPath();
            ctx.arc(sx, baseY - 40, 35, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
        }
        if (z.ability === 'regenerate') {
            ctx.globalAlpha = 0.2 + Math.sin(z.animTimer * 3) * 0.1;
            ctx.fillStyle = '#44FF88';
            ctx.beginPath();
            ctx.arc(sx, baseY - 40, 30, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
        }
        if (z.ability === 'enrage' && z.enraged) {
            ctx.globalAlpha = 0.25 + Math.sin(z.animTimer * 6) * 0.15;
            ctx.fillStyle = '#FF4400';
            ctx.beginPath();
            ctx.arc(sx, baseY - 40, 32, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
        }
        if (z.shieldActive) {
            ctx.globalAlpha = 0.3 + Math.sin(z.animTimer * 4) * 0.1;
            ctx.strokeStyle = crownCol;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(sx, baseY - 40, 38, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = 1;
        }

        // Boss name label
        ctx.font = 'bold 10px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = crownCol;
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;
        const bossName = bt.name || 'BOSS';
        ctx.strokeText(bossName, sx, baseY - 100);
        ctx.fillText(bossName, sx, baseY - 100);
        ctx.textAlign = 'left';
    }
}
