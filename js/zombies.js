class ZombieSystem {
    constructor(difficulty) {
        this.zombies = [];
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
        // Round transition pause
        if (this.roundTransition > 0) {
            this.roundTransition -= dt;
            // Still update existing zombies
            this.updateZombies(dt);
            this.zombies = this.zombies.filter(z =>
                z.x > bike.x - 400 && !(z.state === 'dying' && z.deathTimer <= 0)
            );
            return this.checkBikeCollision(bike);
        }

        // Check if round is complete
        if (this.roundKills >= this.killsPerRound && !this.bossActive) {
            this.round++;
            this.roundKills = 0;

            // Boss every 5 rounds
            if (this.round % 5 === 0) {
                this.spawnBoss(bike.x + 800);
                this.bossActive = true;
            } else {
                this.roundTransition = 2.0; // 2 second pause between rounds
            }
        }

        // Spawn zombies ahead of bike (spawnMult adjusts gap — higher = easier)
        while (this.nextSpawnX < bike.x + ZOMBIE_SPAWN_DISTANCE) {
            this.spawnZombie(this.nextSpawnX);
            const gap = ZOMBIE_MIN_GAP + Math.random() * (ZOMBIE_MAX_GAP - ZOMBIE_MIN_GAP);
            this.nextSpawnX += gap * this.difficulty.spawnMult;
        }

        this.updateZombies(dt);

        // Check if boss was killed
        if (this.bossActive) {
            const bossAlive = this.zombies.some(z => z.isBoss && z.state === 'walking');
            if (!bossAlive) {
                this.bossActive = false;
                this.activeBoss = null;
                this.killsPerRound += 5; // 5 more enemies per round after each boss
                this.roundTransition = 3.0; // longer pause after boss
            }
        }

        // Boss stomp ability → camera shake
        for (const z of this.zombies) {
            if (z.isBoss && z.stompTriggered) {
                z.stompTriggered = false;
                this.lastStomp = true;
            }
        }

        // Remove dead zombies and ones far behind
        this.zombies = this.zombies.filter(z =>
            z.x > bike.x - 400 && !(z.state === 'dying' && z.deathTimer <= 0)
        );

        return this.checkBikeCollision(bike);
    }

    updateZombies(dt) {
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
                // Charger AI: boost speed when bike is close
                if (z.type === 'charger' && z.chargeTarget) {
                    const dist = Math.abs(z.x - z.chargeTarget);
                    if (dist < 300) {
                        z.speed = Math.max(z.speed, 140);
                    }
                }

                // Boss ability logic
                if (z.isBoss && z.ability) {
                    z.abilityTimer += dt;
                    this._updateBossAbility(z, dt);
                }

                // Enraged: speed up when below 50% HP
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
                // Every 6s, burst of speed for 1.5s
                if (z.abilityTimer % 7.5 < 1.5) {
                    z.speed = z.baseSpeed * 3;
                } else {
                    z.speed = z.baseSpeed;
                }
                break;
            case 'summon':
                // At 50% HP, spawn 3 minions once
                if (!z.summoned && z.hp < z.maxHp * 0.5) {
                    z.summoned = true;
                    for (let i = 0; i < 3; i++) {
                        this.spawnZombie(z.x + 40 + i * 30);
                    }
                }
                break;
            case 'shield':
                // Regenerate shield every 8s
                if (!z.shieldActive && z.abilityTimer > 0 && Math.floor(z.abilityTimer) % 8 === 0 && z.abilityTimer - dt < Math.floor(z.abilityTimer)) {
                    z.shieldActive = true;
                }
                break;
            case 'enrage':
                // Progressively faster as HP drops
                const hpPct = z.hp / z.maxHp;
                z.speed = z.baseSpeed * (1 + (1 - hpPct) * 2);
                z.enraged = hpPct < 0.75;
                break;
            case 'regenerate':
                // Heal 1 HP every 3s (up to max)
                if (Math.floor(z.abilityTimer) % 3 === 0 && z.abilityTimer - dt < Math.floor(z.abilityTimer) && z.hp < z.maxHp) {
                    z.hp = Math.min(z.maxHp, z.hp + 1);
                }
                break;
            case 'stomp':
                // Camera shake every 5s (stored as flag, game reads it)
                if (Math.floor(z.abilityTimer) % 5 === 0 && z.abilityTimer - dt < Math.floor(z.abilityTimer)) {
                    z.stompTriggered = true;
                }
                break;
        }
    }

    // Called by GunSystem to apply damage with attribute handling
    applyDamage(z, damage) {
        // Shield blocks first hit
        if (z.shieldActive) {
            z.shieldActive = false;
            z.hitFlash = 1;
            return false; // not killed
        }
        // Armored: reduce damage by 1 (min 1)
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
            return true; // killed
        }
        return false;
    }

    spawnZombie(x) {
        const typeKeys = Object.keys(ZOMBIE_TYPES);
        const type = typeKeys[Math.floor(Math.random() * typeKeys.length)];
        this._createZombie(x, type, false);

        // Swarm spawns in clusters
        if (type === 'swarm') {
            const clusterSize = 2 + Math.floor(Math.random() * 3);
            for (let i = 0; i < clusterSize; i++) {
                this._createZombie(x + (i + 1) * 20, 'swarm', false);
            }
        }
    }

    spawnBoss(x) {
        // Pick a random boss type
        const bossKeys = Object.keys(ZOMBIE_BOSS_TYPES);
        const bossKey = bossKeys[Math.floor(Math.random() * bossKeys.length)];
        const bossDef = ZOMBIE_BOSS_TYPES[bossKey];

        const bossHp = Math.ceil((20 + this.round * 5) * this.difficulty.hpMult);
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
            speed: (20 + Math.min(this.round, 20)) * this.difficulty.speedMult,
            baseSpeed: (20 + Math.min(this.round, 20)) * this.difficulty.speedMult,
            animTimer: 0,
            hitFlash: 0,
            state: 'walking',
            deathTimer: 0,
            // Boss ability state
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

    _createZombie(x, type, isBoss) {
        const def = ZOMBIE_TYPES[type];
        if (!def) return;

        // Apply difficulty multipliers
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
            // Attributes from type definition
            armored: def.armored || false,
            enraged: def.enraged || false,
            shield: def.shield || false,
            shieldActive: def.shield || false,
            explodeRadius: def.explodeRadius || 0,
        };

        // Charger gets target tracking
        if (type === 'charger') {
            z.chargeTarget = x - 200;
        }

        // Scale difficulty with rounds (uses difficulty roundScale)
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

    // Called by GunSystem when a zombie is killed by bullet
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
                this.drawZombieGeneric(ctx, sx, baseY, z);
            }

            // Attribute visual effects
            if (z.shieldActive) {
                // Blue shield bubble
                ctx.globalAlpha = 0.25 + Math.sin(z.animTimer * 4) * 0.1;
                ctx.strokeStyle = '#00AAFF';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(sx, baseY - z.height * 0.5, Math.max(z.width, z.height) * 0.55, 0, Math.PI * 2);
                ctx.stroke();
                ctx.globalAlpha = alpha;
            }
            if (z.enraged && z.hp < z.maxHp * 0.5) {
                // Red rage aura
                ctx.globalAlpha = 0.2 + Math.sin(z.animTimer * 6) * 0.1;
                ctx.fillStyle = '#FF0000';
                ctx.beginPath();
                ctx.arc(sx, baseY - z.height * 0.5, z.width * 0.6, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = alpha;
            }
            if (z.armored) {
                // Gray armor tint overlay
                ctx.globalAlpha = 0.15;
                ctx.fillStyle = '#AAAAAA';
                ctx.fillRect(sx - z.width / 2, baseY - z.height, z.width, z.height);
                ctx.globalAlpha = alpha;
            }

            // Frozen overlay
            if (z.frozen) {
                ctx.globalAlpha = 0.4;
                ctx.fillStyle = '#88DDFF';
                ctx.fillRect(sx - z.width / 2, baseY - z.height, z.width, z.height);
                ctx.globalAlpha = alpha;
            }

            // Hit flash overlay
            if (z.hitFlash > 0) {
                ctx.globalAlpha = z.hitFlash * 0.6;
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(sx - z.width / 2, baseY - z.height, z.width, z.height);
            }

            ctx.restore();
        }
    }

    drawZombieGeneric(ctx, sx, baseY, z) {
        const def = ZOMBIE_TYPES[z.type];
        if (!def) return;

        const w = z.width;
        const h = z.height;
        const bob = Math.sin(z.animTimer * 4) * 2;

        // Determine shape category by size
        const isCrawling = h < 25; // crawlers, worms, dogs, parasites
        const isTiny = w < 16;     // swarm, imp, parasite
        const isHuge = h > 58;     // giant, juggernaut, colossus, titan, abomination, brute

        if (isCrawling) {
            // Crawling/low profile draw
            this.drawCrawlingZombie(ctx, sx, baseY, z, def);
        } else if (isTiny) {
            // Tiny humanoid
            this.drawTinyZombie(ctx, sx, baseY, z, def);
        } else if (isHuge) {
            // Large humanoid
            this.drawHugeZombie(ctx, sx, baseY, z, def);
        } else {
            // Standard humanoid
            this.drawStandardZombie(ctx, sx, baseY, z, def);
        }

        // HP bar for multi-HP enemies
        if (z.maxHp > 1 && z.hp < z.maxHp) {
            const barW = Math.max(20, w);
            const hpPct = z.hp / z.maxHp;
            ctx.fillStyle = '#333333';
            ctx.fillRect(sx - barW / 2, baseY - h - 10, barW, 4);
            ctx.fillStyle = hpPct > 0.5 ? '#44FF44' : '#FF4444';
            ctx.fillRect(sx - barW / 2, baseY - h - 10, barW * hpPct, 4);
        }

        // Special effects
        if (z.type === 'spitter' || z.type === 'acidspewer' || z.type === 'toxic') {
            // Green drool
            ctx.fillStyle = '#44FF00';
            ctx.globalAlpha = 0.5 + Math.sin(z.animTimer * 5) * 0.3;
            ctx.beginPath();
            ctx.arc(sx - 2, baseY - h * 0.65, 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
        }
        if (z.type === 'inferno') {
            // Fire glow
            ctx.globalAlpha = 0.3 + Math.sin(z.animTimer * 8) * 0.2;
            ctx.fillStyle = '#FF4400';
            ctx.beginPath();
            ctx.arc(sx, baseY - h * 0.5, w * 0.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
        }
        if (z.type === 'frost') {
            // Ice crystals
            ctx.globalAlpha = 0.4;
            ctx.fillStyle = '#AADDFF';
            for (let i = 0; i < 3; i++) {
                const cx = sx + Math.sin(z.animTimer + i * 2) * w * 0.4;
                const cy = baseY - h * 0.3 - i * 8;
                ctx.fillRect(cx - 1, cy - 3, 2, 6);
                ctx.fillRect(cx - 3, cy - 1, 6, 2);
            }
            ctx.globalAlpha = 1;
        }
        if (z.type === 'phantom' || z.type === 'wraith' || z.type === 'shadow' || z.type === 'shade') {
            // Ghostly transparency
            ctx.globalAlpha = 0.3 + Math.sin(z.animTimer * 3) * 0.15;
            ctx.fillStyle = def.headColor;
            ctx.beginPath();
            ctx.arc(sx, baseY - h * 0.5, w * 0.7, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
        }
        if (z.type === 'exploder' || z.type === 'bloater' || z.type === 'bloated_runner' || z.type === 'spore' || z.type === 'plaguebearer') {
            // Glowing belly
            const pulse = 0.3 + Math.sin(z.animTimer * 6) * 0.2;
            ctx.globalAlpha = pulse;
            ctx.fillStyle = '#FF6600';
            ctx.beginPath();
            ctx.arc(sx, baseY - h * 0.4, w * 0.35, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
        }
    }

    drawStandardZombie(ctx, sx, baseY, z, def) {
        const bob = Math.sin(z.animTimer * 4) * 2;
        const legSwing = Math.sin(z.animTimer * 4) * 8;
        const h = z.height;

        // Legs
        ctx.strokeStyle = def.bodyColor;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(sx - 4, baseY - h * 0.36);
        ctx.lineTo(sx - 4 - legSwing, baseY);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx + 4, baseY - h * 0.36);
        ctx.lineTo(sx + 4 + legSwing, baseY);
        ctx.stroke();

        // Body
        ctx.fillStyle = def.bodyColor;
        ctx.fillRect(sx - z.width * 0.35, baseY - h * 0.76 + bob, z.width * 0.7, h * 0.44);

        // Arms
        const armSwing = Math.sin(z.animTimer * 3) * 5;
        ctx.strokeStyle = def.bodyColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sx - z.width * 0.35, baseY - h * 0.68 + bob);
        ctx.lineTo(sx - z.width * 0.8, baseY - h * 0.56 + armSwing);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx + z.width * 0.35, baseY - h * 0.68 + bob);
        ctx.lineTo(sx + z.width * 0.8, baseY - h * 0.6 - armSwing);
        ctx.stroke();

        // Head
        ctx.fillStyle = def.headColor;
        ctx.beginPath();
        ctx.arc(sx, baseY - h * 0.88 + bob, h * 0.14, 0, Math.PI * 2);
        ctx.fill();

        // Eyes
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(sx - 3, baseY - h * 0.92 + bob, 2, 2);
        ctx.fillRect(sx + 1, baseY - h * 0.92 + bob, 2, 2);
    }

    drawCrawlingZombie(ctx, sx, baseY, z, def) {
        const crawlBob = Math.sin(z.animTimer * 5) * 2;
        const w = z.width;
        const h = z.height;

        // Body (horizontal ellipse near ground)
        ctx.fillStyle = def.bodyColor;
        ctx.beginPath();
        ctx.ellipse(sx, baseY - h * 0.5 + crawlBob, w * 0.5, h * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();

        // Arms/legs reaching forward
        const armReach = Math.sin(z.animTimer * 5) * 6;
        ctx.strokeStyle = def.bodyColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx - w * 0.4, baseY - h * 0.5 + crawlBob);
        ctx.lineTo(sx - w * 0.7 - armReach, baseY - h * 0.2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx - w * 0.3, baseY - h * 0.6 + crawlBob);
        ctx.lineTo(sx - w * 0.6 + armReach, baseY - h * 0.3);
        ctx.stroke();

        // Head
        ctx.fillStyle = def.headColor;
        ctx.beginPath();
        ctx.arc(sx - w * 0.4, baseY - h * 0.7 + crawlBob, h * 0.25, 0, Math.PI * 2);
        ctx.fill();

        // Eye
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(sx - w * 0.45, baseY - h * 0.75 + crawlBob, 2, 2);
    }

    drawTinyZombie(ctx, sx, baseY, z, def) {
        const bob = Math.sin(z.animTimer * 6) * 1.5;
        const h = z.height;

        // Tiny body
        ctx.fillStyle = def.bodyColor;
        ctx.fillRect(sx - 4, baseY - h * 0.8 + bob, 8, h * 0.5);

        // Tiny legs
        ctx.strokeStyle = def.bodyColor;
        ctx.lineWidth = 2;
        const legSwing = Math.sin(z.animTimer * 6) * 4;
        ctx.beginPath();
        ctx.moveTo(sx - 2, baseY - h * 0.3);
        ctx.lineTo(sx - 2 - legSwing, baseY);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx + 2, baseY - h * 0.3);
        ctx.lineTo(sx + 2 + legSwing, baseY);
        ctx.stroke();

        // Tiny head
        ctx.fillStyle = def.headColor;
        ctx.beginPath();
        ctx.arc(sx, baseY - h * 0.88 + bob, h * 0.15, 0, Math.PI * 2);
        ctx.fill();

        // Eye
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(sx - 1, baseY - h * 0.9 + bob, 1, 1);
    }

    drawHugeZombie(ctx, sx, baseY, z, def) {
        const bob = Math.sin(z.animTimer * 3) * 1.5;
        const legSwing = Math.sin(z.animTimer * 3) * 6;
        const w = z.width;
        const h = z.height;

        // Thick legs
        ctx.strokeStyle = def.bodyColor;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(sx - w * 0.2, baseY - h * 0.35);
        ctx.lineTo(sx - w * 0.2 - legSwing, baseY);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx + w * 0.2, baseY - h * 0.35);
        ctx.lineTo(sx + w * 0.2 + legSwing, baseY);
        ctx.stroke();

        // Wide body
        ctx.fillStyle = def.bodyColor;
        ctx.fillRect(sx - w * 0.4, baseY - h * 0.78 + bob, w * 0.8, h * 0.45);

        // Thick arms
        ctx.strokeStyle = def.bodyColor;
        ctx.lineWidth = 5;
        const armSwing = Math.sin(z.animTimer * 2.5) * 4;
        ctx.beginPath();
        ctx.moveTo(sx - w * 0.4, baseY - h * 0.65 + bob);
        ctx.lineTo(sx - w * 0.65, baseY - h * 0.4 + armSwing);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx + w * 0.4, baseY - h * 0.65 + bob);
        ctx.lineTo(sx + w * 0.65, baseY - h * 0.42 - armSwing);
        ctx.stroke();

        // Big head
        ctx.fillStyle = def.headColor;
        ctx.beginPath();
        ctx.arc(sx, baseY - h * 0.88 + bob, h * 0.12, 0, Math.PI * 2);
        ctx.fill();

        // Eyes
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(sx - 4, baseY - h * 0.9 + bob, 3, 3);
        ctx.fillRect(sx + 1, baseY - h * 0.9 + bob, 3, 3);
    }

    drawBoss(ctx, sx, baseY, z) {
        const bob = Math.sin(z.animTimer * 2) * 2;
        const legSwing = Math.sin(z.animTimer * 2) * 5;
        const bt = z.bossType || { bodyColor: '#4A1A1A', headColor: '#5A2A2A', crownColor: '#FFD700' };
        const bodyCol = bt.bodyColor;
        const headCol = bt.headColor;
        const crownCol = bt.crownColor;

        // Massive legs
        ctx.strokeStyle = bodyCol;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(sx - 12, baseY - 30);
        ctx.lineTo(sx - 12 - legSwing, baseY);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx + 12, baseY - 30);
        ctx.lineTo(sx + 12 + legSwing, baseY);
        ctx.stroke();

        // Massive body
        ctx.fillStyle = bodyCol;
        ctx.fillRect(sx - 25, baseY - 65 + bob, 50, 38);

        // Armor plates
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.fillRect(sx - 22, baseY - 62 + bob, 10, 10);
        ctx.fillRect(sx + 12, baseY - 62 + bob, 10, 10);
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.fillRect(sx - 15, baseY - 50 + bob, 30, 5);

        // Massive arms
        ctx.strokeStyle = bodyCol;
        ctx.lineWidth = 8;
        const armSwing = Math.sin(z.animTimer * 1.5) * 6;
        ctx.beginPath();
        ctx.moveTo(sx - 25, baseY - 55 + bob);
        ctx.lineTo(sx - 38, baseY - 35 + armSwing);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx + 25, baseY - 55 + bob);
        ctx.lineTo(sx + 38, baseY - 37 - armSwing);
        ctx.stroke();

        // Huge head
        ctx.fillStyle = headCol;
        ctx.beginPath();
        ctx.arc(sx, baseY - 72 + bob, 12, 0, Math.PI * 2);
        ctx.fill();

        // Glowing eyes (color matches crown)
        ctx.fillStyle = crownCol;
        ctx.beginPath();
        ctx.arc(sx - 4, baseY - 74 + bob, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx + 4, baseY - 74 + bob, 3, 0, Math.PI * 2);
        ctx.fill();
        // Eye glow
        ctx.globalAlpha = 0.3;
        ctx.beginPath();
        ctx.arc(sx, baseY - 73 + bob, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Crown (boss type colored)
        ctx.fillStyle = crownCol;
        ctx.beginPath();
        ctx.moveTo(sx - 12, baseY - 84 + bob);
        ctx.lineTo(sx - 8, baseY - 92 + bob);
        ctx.lineTo(sx - 4, baseY - 86 + bob);
        ctx.lineTo(sx, baseY - 94 + bob);
        ctx.lineTo(sx + 4, baseY - 86 + bob);
        ctx.lineTo(sx + 8, baseY - 92 + bob);
        ctx.lineTo(sx + 12, baseY - 84 + bob);
        ctx.closePath();
        ctx.fill();

        // Ability aura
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
            ctx.fillStyle = '#44FF44';
            ctx.beginPath();
            ctx.arc(sx, baseY - 40, 30, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
        }
        if (z.ability === 'enrage' && z.enraged) {
            ctx.globalAlpha = 0.25 + Math.sin(z.animTimer * 6) * 0.15;
            ctx.fillStyle = '#FF2200';
            ctx.beginPath();
            ctx.arc(sx, baseY - 40, 32, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
        }

        // Shield bubble (if active)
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
