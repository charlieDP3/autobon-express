class Bullet {
    constructor(worldX, worldY, vx, vy, damage, color, piercing, explosive, originX, flameLife, gunId, heatSeeking) {
        this.worldX = worldX;
        this.worldY = worldY;
        this.vx = vx;
        this.vy = vy;
        this.damage = damage;
        this.color = color;
        this.piercing = piercing || false;
        this.explosive = explosive || 0;
        this.originX = originX;
        this.flameLife = flameLife || 0;
        this.gunId = gunId || 'pistol';
        this.heatSeeking = heatSeeking || false;
        this.grenadeArc = false;
        this.rocketTrail = false;
        this.plasmaCharge = false;
        this.plasmaGlow = 0;
        this.freeze = false;
        this.chainLightning = 0;
        this.acidDOT = false;
        this.returning = false;
        this.gravityPull = false;
        this.reversed = false;
        this.alive = true;
        this.prevX = worldX;
    }
}

class GunSystem {
    constructor(gunId) {
        this.originalGunId = gunId || 'pistol';
        this.gunId = this.originalGunId;
        this.config = GUNS[this.gunId];
        this.bullets = [];
        this.cooldown = 0;
        this.ammo = this.config.ammo;
        this.spinUpTimer = 0;
        this.burstQueue = 0;
        this.burstCooldown = 0;
        this.killEvents = [];
        this.switchedToPistol = false;
        this.meleePending = null;
        this.acidPuddles = [];
        this.gravityWells = [];
    }

    reset() {
        // Restore original gun (in case we auto-switched to pistol)
        this.gunId = this.originalGunId;
        this.config = GUNS[this.gunId];
        this.bullets = [];
        this.cooldown = 0;
        this.ammo = this.config.ammo;
        this.spinUpTimer = 0;
        this.burstQueue = 0;
        this.burstCooldown = 0;
        this.killEvents = [];
        this.switchedToPistol = false;
        this.meleePending = null;
        this.acidPuddles = [];
        this.gravityWells = [];
    }

    update(bike, input, zombieSystem, particles, camera, dt) {
        this.killEvents = [];

        // Handle burst queue (M16)
        if (this.burstQueue > 0) {
            this.burstCooldown -= dt;
            if (this.burstCooldown <= 0 && this.ammo > 0) {
                this.fireBullet(bike, particles, camera);
                this.burstQueue--;
                this.burstCooldown = this.config.burstDelay || 0.05;
            }
        }

        this.cooldown -= dt;

        const isFiring = input.isHeld('KeyF');

        // Minigun spin-up
        if (this.config.spinUp) {
            if (isFiring) {
                this.spinUpTimer = Math.min(this.spinUpTimer + dt, this.config.spinUp);
            } else {
                this.spinUpTimer = Math.max(0, this.spinUpTimer - dt * 2);
            }
        }

        // Fire
        if (isFiring && this.cooldown <= 0 && this.ammo > 0 && this.burstQueue <= 0) {
            if (this.config.burst) {
                // Burst fire (M16): fire first bullet, queue the rest
                this.fireBullet(bike, particles, camera);
                this.burstQueue = this.config.burst - 1;
                this.burstCooldown = this.config.burstDelay || 0.05;
                this.cooldown = 1 / this.config.fireRate;
            } else if (this.config.pellets) {
                // Shotgun: fire pellets in an evenly-spaced cone fan
                const totalSpread = this.config.spread * 2;
                for (let i = 0; i < this.config.pellets; i++) {
                    const t = this.config.pellets > 1
                        ? (i / (this.config.pellets - 1)) - 0.5
                        : 0;
                    const angle = t * totalSpread + (Math.random() - 0.5) * 0.03;
                    this.fireBullet(bike, particles, camera, angle, i > 0);
                }
                this.ammo = this.ammo === Infinity ? Infinity : this.ammo + (this.config.pellets - 1);
                this.cooldown = 1 / this.config.fireRate;
            } else if (this.config.flameParticles) {
                // Flamethrower: fire multiple particles in a cone
                let effectiveRate = this.config.fireRate;
                for (let i = 0; i < this.config.flameParticles; i++) {
                    const angle = (Math.random() - 0.5) * this.config.spread * 2;
                    this.fireBullet(bike, particles, camera, angle, i > 0);
                }
                this.ammo = this.ammo === Infinity ? Infinity : this.ammo + (this.config.flameParticles - 1);
                this.cooldown = 1 / effectiveRate;
            } else {
                // Normal single shot
                let effectiveRate = this.config.fireRate;
                if (this.config.spinUp) {
                    effectiveRate = this.config.fireRate * Math.max(0.1, this.spinUpTimer / this.config.spinUp);
                }
                this.fireBullet(bike, particles, camera);
                this.cooldown = 1 / effectiveRate;
            }
        }

        // Auto-switch to pistol when out of ammo
        if (this.ammo <= 0 && this.ammo !== Infinity && !this.switchedToPistol) {
            this.gunId = 'pistol';
            this.config = GUNS.pistol;
            this.ammo = Infinity;
            this.switchedToPistol = true;
            this.spinUpTimer = 0;
            this.burstQueue = 0;
        }

        // Update bullets
        for (const b of this.bullets) {
            b.prevX = b.worldX;

            // Heat-seeking logic (Destroyer)
            if (b.heatSeeking && zombieSystem) {
                let nearest = null;
                let nearestDist = Infinity;
                for (const z of zombieSystem.zombies) {
                    if (z.state !== 'walking') continue;
                    const dx = z.x - b.worldX;
                    const dy = (z.height / 2) - b.worldY;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < nearestDist && dx > -50) { // prefer targets ahead
                        nearestDist = dist;
                        nearest = z;
                    }
                }
                if (nearest) {
                    const dx = nearest.x - b.worldX;
                    const dy = (nearest.height / 2) - b.worldY;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist > 1) {
                        const turnRate = 8; // radians/sec steering
                        const currentAngle = Math.atan2(b.vy, b.vx);
                        let targetAngle = Math.atan2(dy, dx);
                        let diff = targetAngle - currentAngle;
                        while (diff > Math.PI) diff -= Math.PI * 2;
                        while (diff < -Math.PI) diff += Math.PI * 2;
                        const steer = Math.sign(diff) * Math.min(Math.abs(diff), turnRate * dt);
                        const newAngle = currentAngle + steer;
                        const speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
                        b.vx = Math.cos(newAngle) * speed;
                        b.vy = Math.sin(newAngle) * speed;
                    }
                }
            }

            b.worldX += b.vx * dt;
            b.worldY += b.vy * dt;

            // Flame bullets have gravity and short life
            if (b.flameLife > 0) {
                b.flameLife -= dt;
                b.vy -= 100 * dt;
                if (b.flameLife <= 0) b.alive = false;
            }

            // Grenade arc: heavy gravity, bounce off ground
            if (b.grenadeArc) {
                b.vy -= 600 * dt;
                if (b.worldY <= 0 && b.vy < 0) {
                    b.worldY = 0;
                    b.vy = Math.abs(b.vy) * 0.4;
                    b.vx *= 0.7;
                    if (Math.abs(b.vy) < 30) {
                        b.alive = false; // explode on final bounce
                    }
                }
            }

            // Rocket trail: slight upward drift to simulate thrust
            if (b.rocketTrail) {
                b.vy += 20 * dt;
            }

            // Plasma charge: grows over time (visual glow)
            if (b.plasmaCharge) {
                b.plasmaGlow = Math.min(1, (b.plasmaGlow || 0) + dt * 2);
            }

            // Boomerang: reverse direction after traveling 400px
            if (b.returning && !b.reversed) {
                if (Math.abs(b.worldX - b.originX) > 400) {
                    b.vx = -b.vx;
                    b.reversed = true;
                }
            }
            if (b.returning && b.reversed && b.worldX < b.originX - 50) {
                b.alive = false;
            }

            // Gravity gun: create well at max range or when bullet drops to ground
            if (b.gravityPull && (b.worldX - b.originX > 400 || b.worldY <= 0)) {
                this.gravityWells.push({ x: b.worldX, radius: 200, timer: 3.0 });
                b.alive = false;
            }

            // Remove bullets beyond max distance
            if (b.worldX - b.originX > BULLET_MAX_DISTANCE) {
                b.alive = false;
            }
        }

        // Process melee hits
        if (this.meleePending && zombieSystem) {
            const m = this.meleePending;
            const zombies = zombieSystem.zombies || [];
            for (const z of zombies) {
                if (z.state !== 'walking') continue;
                const dist = Math.abs(z.x - m.x);
                if (dist < m.range) {
                    z.hp -= m.damage;
                    z.hitFlash = 1.0;
                    if (z.hp <= 0) {
                        z.state = 'dying';
                        z.deathTimer = 0.3;
                        zombieSystem.killCount = (zombieSystem.killCount || 0) + 1;
                        if (typeof sound !== 'undefined') sound.playEnemyDeath();
                    }
                }
            }
            this.meleePending = null;
        }

        // Update acid puddles
        for (let i = this.acidPuddles.length - 1; i >= 0; i--) {
            const p = this.acidPuddles[i];
            p.timer -= dt;
            if (p.timer <= 0) { this.acidPuddles.splice(i, 1); continue; }
            if (zombieSystem) {
                const zombies = zombieSystem.zombies || [];
                for (const z of zombies) {
                    if (z.state !== 'walking') continue;
                    if (Math.abs(z.x - p.x) < 60) {
                        z.hp -= (p.dps || 1) * dt;
                        if (z.hp <= 0) { z.state = 'dying'; z.deathTimer = 0.3; zombieSystem.killCount = (zombieSystem.killCount || 0) + 1; if (typeof sound !== 'undefined') sound.playEnemyDeath(); }
                    }
                }
            }
        }

        // Update gravity wells
        for (let i = this.gravityWells.length - 1; i >= 0; i--) {
            const g = this.gravityWells[i];
            g.timer -= dt;
            if (g.timer <= 0) { this.gravityWells.splice(i, 1); continue; }
            if (zombieSystem) {
                const zombies = zombieSystem.zombies || [];
                for (const z of zombies) {
                    if (z.state !== 'walking') continue;
                    const dist = Math.abs(z.x - g.x);
                    if (dist < g.radius && dist > 10) {
                        const pull = z.x > g.x ? -80 * dt : 80 * dt;
                        z.x += pull;
                        // Gravity well deals damage over time to caught enemies
                        const wellDPS = this.config.wellDPS || 3;
                        z.hp -= wellDPS * dt;
                        z.hitFlash = 0.5;
                        if (z.hp <= 0) {
                            z.state = 'dying'; z.deathTimer = 0.3;
                            zombieSystem.killCount = (zombieSystem.killCount || 0) + 1;
                            if (typeof sound !== 'undefined') sound.playEnemyDeath();
                        }
                    }
                }
            }
        }

        // Bullet-zombie collision
        this.checkBulletHits(zombieSystem, particles, camera);

        // Remove dead bullets
        this.bullets = this.bullets.filter(b => b.alive);
    }

    fireBullet(bike, particles, camera, overrideAngle, skipSound) {
        // Melee weapons: instant hit in range, no bullet spawned
        if (this.config.melee) {
            if (!skipSound && typeof sound !== 'undefined') sound.playGunshot(this.config.id || this.gunId);
            // Mark pending melee hit for processing in update
            this.meleePending = { x: bike.x, range: this.config.meleeRange || 100, damage: this.config.damage };
            return;
        }

        const spread = this.config.spread;
        const spreadAngle = (overrideAngle !== undefined)
            ? overrideAngle
            : (Math.random() - 0.5) * spread * 2;
        const speed = this.config.bulletSpeed;
        const vx = speed * Math.cos(spreadAngle);
        const vy = speed * Math.sin(spreadAngle);

        const bulletX = bike.x + 30;
        const bulletY = bike.worldY + 20;

        const bullet = new Bullet(
            bulletX, bulletY,
            vx, vy,
            this.config.damage,
            this.config.bulletColor,
            this.config.piercing || false,
            this.config.explosive || 0,
            bulletX,
            this.config.flameLife || 0,
            this.config.id || this.gunId,
            this.config.heatSeeking || false
        );
        if (this.config.grenadeArc) bullet.grenadeArc = true;
        if (this.config.rocketTrail) bullet.rocketTrail = true;
        if (this.config.plasmaCharge) { bullet.plasmaCharge = true; bullet.plasmaGlow = 0; }
        bullet.freeze = this.config.freeze || false;
        bullet.chainLightning = this.config.chainLightning || 0;
        bullet.acidDOT = this.config.acidDOT || false;
        bullet.returning = this.config.returning || false;
        bullet.gravityPull = this.config.gravityPull || false;
        bullet.reversed = false;
        this.bullets.push(bullet);

        if (this.ammo !== Infinity) {
            this.ammo--;
        }

        // Muzzle flash particle
        const sx = camera.worldToScreenX(bulletX);
        const sy = camera.worldToScreenY(bulletY);
        particles.spawnMuzzleFlash(sx, sy, camera);

        // Sound (skip for extra pellets/particles to avoid spam)
        if (!skipSound && typeof sound !== 'undefined') {
            sound.playGunshot(this.config.id || this.gunId);
        }
    }

    checkBulletHits(zombieSystem, particles, camera) {
        for (const b of this.bullets) {
            if (!b.alive) continue;

            for (const z of zombieSystem.zombies) {
                if (z.state !== 'walking') continue;

                const zLeft = z.x - z.width / 2;
                const zRight = z.x + z.width / 2;
                const zTop = z.height;

                // Swept collision: check if bullet path crossed zombie
                const bMinX = Math.min(b.prevX, b.worldX);
                const bMaxX = Math.max(b.prevX, b.worldX);

                if (bMaxX > zLeft && bMinX < zRight &&
                    b.worldY >= 0 && b.worldY <= zTop) {

                    // Hit!
                    z.hp -= b.damage;
                    z.hitFlash = 1.0;

                    const isHeadshot = b.worldY > zTop * HEADSHOT_Y_THRESHOLD;

                    if (z.hp <= 0) {
                        z.state = 'dying';
                        z.deathTimer = 0.3;
                        zombieSystem.killCount++;

                        if (typeof sound !== 'undefined') sound.playEnemyDeath();

                        this.killEvents.push({
                            type: z.type,
                            headshot: isHeadshot,
                            worldX: z.x,
                            worldY: z.height / 2,
                        });

                        // Exploder: damage nearby zombies
                        const typeConfig = (ZOMBIE_TYPES[z.type] || (typeof CYBORG_TYPES !== 'undefined' && CYBORG_TYPES[z.type]));
                        if (typeConfig && typeConfig.explodeRadius) {
                            this.triggerExplosionAt(z.x, z.height / 2,
                                typeConfig.explodeRadius,
                                zombieSystem, particles, camera);
                        }

                        // Blood particles
                        const sx = camera.worldToScreenX(z.x);
                        const sy = camera.worldToScreenY(z.height / 2);
                        particles.spawnBloodSplatter(sx, sy, camera);
                    }

                    if (!b.piercing) {
                        b.alive = false;
                    }

                    // Explosive bullets
                    if (b.explosive > 0) {
                        this.triggerExplosionAt(b.worldX, b.worldY,
                            b.explosive, zombieSystem, particles, camera);
                        b.alive = false;
                    }

                    // Freeze effect
                    if (b.freeze) {
                        z.frozen = true;
                        z.frozenTimer = this.config.freezeDuration || 2.0;
                    }

                    // Chain lightning
                    if (b.chainLightning && b.chainLightning > 0) {
                        const chainTargets = [];
                        for (const z2 of zombieSystem.zombies) {
                            if (z2 === z || z2.state !== 'walking') continue;
                            if (Math.abs(z2.x - z.x) < (this.config.chainRange || 150)) {
                                chainTargets.push(z2);
                                if (chainTargets.length >= b.chainLightning) break;
                            }
                        }
                        for (const ct of chainTargets) {
                            ct.hp -= this.config.damage;
                            ct.hitFlash = 1.0;
                            if (ct.hp <= 0) { ct.state = 'dying'; ct.deathTimer = 0.3; zombieSystem.killCount = (zombieSystem.killCount || 0) + 1; if (typeof sound !== 'undefined') sound.playEnemyDeath(); }
                        }
                    }

                    // Acid puddle on ground hit
                    if (b.acidDOT && b.worldY <= 0) {
                        this.acidPuddles.push({ x: b.worldX, timer: this.config.acidDuration || 3, dps: this.config.acidDPS || 1 });
                        b.alive = false;
                    }

                    // Gravity well
                    if (b.gravityPull) {
                        this.gravityWells.push({ x: b.worldX, radius: this.config.pullRadius || 200, timer: this.config.pullDuration || 3 });
                        b.alive = false;
                    }

                    if (!b.piercing) break;
                }
            }
        }
    }

    triggerExplosionAt(worldX, worldY, radius, zombieSystem, particles, camera) {
        const sx = camera.worldToScreenX(worldX);
        const sy = camera.worldToScreenY(worldY);
        particles.spawnExplosion(sx, sy, camera);

        if (typeof sound !== 'undefined') sound.playExplosion();

        // Damage nearby zombies
        for (const z of zombieSystem.zombies) {
            if (z.state !== 'walking') continue;
            const dist = Math.abs(z.x - worldX);
            if (dist < radius) {
                z.hp -= 3;
                z.hitFlash = 1.0;
                if (z.hp <= 0 && z.state === 'walking') {
                    z.state = 'dying';
                    z.deathTimer = 0.3;
                    zombieSystem.killCount++;
                    this.killEvents.push({
                        type: z.type,
                        headshot: false,
                        worldX: z.x,
                        worldY: z.height / 2,
                    });
                }
            }
        }
    }

    draw(ctx, camera) {
        for (const b of this.bullets) {
            const sx = camera.worldToScreenX(b.worldX);
            const sy = camera.worldToScreenY(b.worldY);

            if (sx < -20 || sx > CANVAS_WIDTH + 20) continue;

            this.drawBullet(ctx, sx, sy, b);
        }

        // Draw acid puddles
        for (const p of this.acidPuddles) {
            const sx = camera.worldToScreenX(p.x);
            const sy = GROUND_SCREEN_Y;
            ctx.fillStyle = 'rgba(68, 255, 0, 0.3)';
            ctx.beginPath();
            ctx.ellipse(sx, sy, 30, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(100, 255, 50, 0.5)';
            ctx.beginPath();
            ctx.ellipse(sx, sy, 15, 3, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        // Draw gravity wells
        for (const g of this.gravityWells) {
            const sx = camera.worldToScreenX(g.x);
            const sy = GROUND_SCREEN_Y - 40;
            ctx.strokeStyle = 'rgba(153, 68, 255, 0.4)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(sx, sy, g.radius / 3, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(187, 102, 255, 0.2)';
            ctx.beginPath();
            ctx.arc(sx, sy, g.radius / 2, 0, Math.PI * 2);
            ctx.stroke();
        }
    }

    drawBullet(ctx, sx, sy, b) {
        switch (b.gunId) {
            case 'pistol':
                ctx.fillStyle = '#FFFF00';
                ctx.beginPath();
                ctx.arc(sx, sy, 2, 0, Math.PI * 2);
                ctx.fill();
                break;
            case 'deagle':
                ctx.fillStyle = '#FFD700';
                ctx.beginPath();
                ctx.arc(sx, sy, 3, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 0.3;
                ctx.beginPath();
                ctx.arc(sx, sy, 6, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 1;
                break;
            case 'dualuzis':
                ctx.fillStyle = '#FFAA00';
                ctx.beginPath();
                ctx.arc(sx, sy, 1.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#FF8800';
                ctx.globalAlpha = 0.4;
                ctx.fillRect(sx - 8, sy - 0.5, 6, 1);
                ctx.globalAlpha = 1;
                break;
            case 'smg':
                ctx.fillStyle = '#44FF44';
                ctx.fillRect(sx - 4, sy - 1, 8, 2);
                break;
            case 'ak47':
                ctx.fillStyle = '#FF6622';
                ctx.fillRect(sx - 5, sy - 1.5, 10, 3);
                break;
            case 'm16':
                ctx.fillStyle = '#CCFFCC';
                ctx.fillRect(sx - 5, sy - 1, 10, 2);
                ctx.fillStyle = '#44FF44';
                ctx.globalAlpha = 0.3;
                ctx.fillRect(sx - 12, sy - 0.5, 7, 1);
                ctx.globalAlpha = 1;
                break;
            case 'scar':
                ctx.fillStyle = '#FFAA44';
                ctx.fillRect(sx - 6, sy - 2, 12, 4);
                break;
            case 'minigun':
                ctx.fillStyle = '#FF4444';
                ctx.beginPath();
                ctx.arc(sx, sy, 1.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 0.2;
                ctx.beginPath();
                ctx.arc(sx, sy, 4, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 1;
                break;
            case 'shotgun':
                ctx.fillStyle = '#CCCCCC';
                ctx.beginPath();
                ctx.arc(sx, sy, 2, 0, Math.PI * 2);
                ctx.fill();
                ctx.beginPath();
                ctx.arc(sx - 2, sy + 2, 1.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.beginPath();
                ctx.arc(sx - 2, sy - 2, 1.5, 0, Math.PI * 2);
                ctx.fill();
                break;
            case 'sniper':
                ctx.fillStyle = '#00FFFF';
                ctx.fillRect(sx - 15, sy - 0.5, 30, 1);
                ctx.globalAlpha = 0.3;
                ctx.fillRect(sx - 20, sy - 1, 40, 2);
                ctx.globalAlpha = 1;
                break;
            case 'rpg':
                // Rocket body (olive tube)
                ctx.fillStyle = '#556B2F';
                ctx.fillRect(sx - 5, sy - 2.5, 10, 5);
                // Warhead cone (red/orange)
                ctx.fillStyle = '#CC2200';
                ctx.beginPath();
                ctx.moveTo(sx + 5, sy - 3);
                ctx.lineTo(sx + 10, sy);
                ctx.lineTo(sx + 5, sy + 3);
                ctx.closePath();
                ctx.fill();
                // Fins
                ctx.fillStyle = '#444422';
                ctx.fillRect(sx - 6, sy - 5, 3, 2);
                ctx.fillRect(sx - 6, sy + 3, 3, 2);
                // Rocket flame trail (animated)
                ctx.fillStyle = '#FF6600';
                ctx.globalAlpha = 0.8;
                ctx.beginPath();
                ctx.arc(sx - 7, sy, 3 + Math.random() * 1.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#FFAA00';
                ctx.globalAlpha = 0.5;
                ctx.beginPath();
                ctx.arc(sx - 12, sy, 2 + Math.random() * 2, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#FF4400';
                ctx.globalAlpha = 0.3;
                ctx.beginPath();
                ctx.arc(sx - 16, sy + (Math.random() - 0.5) * 3, 2 + Math.random(), 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 1;
                break;
            case 'flamethrower':
                const alpha = Math.max(0.3, (b.flameLife || 0.15) / 0.3);
                ctx.globalAlpha = alpha;
                ctx.fillStyle = b.color;
                ctx.beginPath();
                ctx.arc(sx, sy, 3 + Math.random() * 2, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 1;
                break;
            case 'crossbow':
                ctx.fillStyle = '#88FF88';
                ctx.fillRect(sx - 6, sy - 0.5, 12, 1);
                ctx.fillRect(sx + 4, sy - 3, 1, 6);
                break;
            case 'destroyer':
                // Massive missile body
                ctx.fillStyle = '#880022';
                ctx.fillRect(sx - 18, sy - 8, 36, 16);
                // Warhead cone
                ctx.fillStyle = '#FF0044';
                ctx.beginPath();
                ctx.moveTo(sx + 18, sy);
                ctx.lineTo(sx + 30, sy - 10);
                ctx.lineTo(sx + 30, sy + 10);
                ctx.closePath();
                ctx.fill();
                // Fins
                ctx.fillStyle = '#660022';
                ctx.fillRect(sx - 20, sy - 14, 8, 6);
                ctx.fillRect(sx - 20, sy + 8, 8, 6);
                // Exhaust flame trail
                ctx.fillStyle = '#FF6600';
                ctx.globalAlpha = 0.7;
                ctx.beginPath();
                ctx.arc(sx - 22, sy, 6 + Math.random() * 3, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#FFAA00';
                ctx.globalAlpha = 0.4;
                ctx.beginPath();
                ctx.arc(sx - 30, sy, 5 + Math.random() * 5, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#FF4400';
                ctx.globalAlpha = 0.3;
                ctx.beginPath();
                ctx.arc(sx - 38, sy + (Math.random() - 0.5) * 6, 4 + Math.random() * 3, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 1;
                break;
            case 'laser':
                ctx.fillStyle = '#FF00FF';
                ctx.fillRect(sx - 10, sy - 0.5, 20, 1);
                ctx.globalAlpha = 0.4;
                ctx.fillStyle = '#FF88FF';
                ctx.fillRect(sx - 12, sy - 1.5, 24, 3);
                ctx.globalAlpha = 0.15;
                ctx.fillRect(sx - 14, sy - 3, 28, 6);
                ctx.globalAlpha = 1;
                break;
            case 'grenade':
                // Grenade body (round, dark green with texture)
                ctx.fillStyle = '#3B5323';
                ctx.beginPath();
                ctx.arc(sx, sy, 5, 0, Math.PI * 2);
                ctx.fill();
                // Pineapple texture grid
                ctx.strokeStyle = '#2A3A1A';
                ctx.lineWidth = 0.5;
                ctx.beginPath();
                ctx.moveTo(sx - 4, sy); ctx.lineTo(sx + 4, sy);
                ctx.moveTo(sx, sy - 4); ctx.lineTo(sx, sy + 4);
                ctx.stroke();
                // Spoon (lever)
                ctx.fillStyle = '#888866';
                ctx.fillRect(sx - 1, sy - 7, 2, 4);
                // Fuse spark trail
                ctx.fillStyle = '#FFDD00';
                ctx.globalAlpha = 0.7;
                ctx.beginPath();
                ctx.arc(sx - 3 - Math.random() * 4, sy - 1 + (Math.random() - 0.5) * 4, 1.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#FF8800';
                ctx.beginPath();
                ctx.arc(sx - 6 - Math.random() * 3, sy + (Math.random() - 0.5) * 4, 1, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 1;
                break;
            case 'plasma':
                // Growing plasma orb
                const pGlow = b.plasmaGlow || 0;
                const pSize = 5 + pGlow * 4;
                // Outer energy field
                ctx.fillStyle = '#00CCFF';
                ctx.globalAlpha = 0.1 + pGlow * 0.1;
                ctx.beginPath();
                ctx.arc(sx, sy, pSize + 10, 0, Math.PI * 2);
                ctx.fill();
                // Mid glow
                ctx.fillStyle = '#44DDFF';
                ctx.globalAlpha = 0.2 + pGlow * 0.15;
                ctx.beginPath();
                ctx.arc(sx, sy, pSize + 5, 0, Math.PI * 2);
                ctx.fill();
                // Core
                ctx.fillStyle = '#AAEEFF';
                ctx.globalAlpha = 0.9;
                ctx.beginPath();
                ctx.arc(sx, sy, pSize, 0, Math.PI * 2);
                ctx.fill();
                // Hot white center
                ctx.fillStyle = '#FFFFFF';
                ctx.beginPath();
                ctx.arc(sx, sy, pSize * 0.4, 0, Math.PI * 2);
                ctx.fill();
                // Electric arcs (random lines)
                ctx.strokeStyle = '#00EEFF';
                ctx.lineWidth = 1;
                ctx.globalAlpha = 0.6;
                for (let a = 0; a < 3; a++) {
                    const angle = Math.random() * Math.PI * 2;
                    const len = pSize + 4 + Math.random() * 6;
                    ctx.beginPath();
                    ctx.moveTo(sx, sy);
                    const mx = sx + Math.cos(angle) * len * 0.5 + (Math.random() - 0.5) * 4;
                    const my = sy + Math.sin(angle) * len * 0.5 + (Math.random() - 0.5) * 4;
                    ctx.lineTo(mx, my);
                    ctx.lineTo(sx + Math.cos(angle) * len, sy + Math.sin(angle) * len);
                    ctx.stroke();
                }
                ctx.globalAlpha = 1;
                break;
            case 'railgun':
                ctx.fillStyle = '#4444FF';
                ctx.fillRect(sx - 20, sy - 0.5, 40, 1);
                ctx.globalAlpha = 0.5;
                ctx.fillStyle = '#8888FF';
                ctx.fillRect(sx - 25, sy - 1.5, 50, 3);
                ctx.globalAlpha = 0.2;
                ctx.fillStyle = '#AAAAFF';
                ctx.fillRect(sx - 30, sy - 3, 60, 6);
                ctx.globalAlpha = 1;
                break;
            case 'icegun':
                ctx.fillStyle = '#88DDFF';
                ctx.beginPath();
                ctx.moveTo(sx, sy - 4);
                ctx.lineTo(sx + 4, sy);
                ctx.lineTo(sx, sy + 4);
                ctx.lineTo(sx - 4, sy);
                ctx.closePath();
                ctx.fill();
                break;
            case 'thunderstaff':
                ctx.strokeStyle = '#FFFF44';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(sx - 6, sy - 3);
                ctx.lineTo(sx - 2, sy);
                ctx.lineTo(sx + 2, sy - 3);
                ctx.lineTo(sx + 6, sy);
                ctx.stroke();
                break;
            case 'acidlauncher':
                ctx.fillStyle = '#66FF22';
                ctx.beginPath();
                ctx.arc(sx, sy, 4, 0, Math.PI * 2);
                ctx.fill();
                break;
            case 'boomerang':
                ctx.save();
                ctx.translate(sx, sy);
                ctx.rotate(performance.now() / 100);
                ctx.fillStyle = '#DDAA66';
                ctx.beginPath();
                ctx.arc(0, 0, 5, 0, Math.PI, true);
                ctx.fill();
                ctx.restore();
                break;
            case 'shuriken':
                ctx.save();
                ctx.translate(sx, sy);
                ctx.rotate(performance.now() / 60);
                ctx.fillStyle = '#CCCCCC';
                for (let p = 0; p < 4; p++) {
                    ctx.fillRect(-1, -5, 2, 5);
                    ctx.rotate(Math.PI / 2);
                }
                ctx.restore();
                break;
            case 'gravitygun':
                ctx.fillStyle = 'rgba(153, 68, 255, 0.6)';
                ctx.beginPath();
                ctx.arc(sx, sy, 5, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = 'rgba(187, 102, 255, 0.3)';
                ctx.beginPath();
                ctx.arc(sx, sy, 8, 0, Math.PI * 2);
                ctx.fill();
                break;
            default:
                ctx.fillStyle = b.color;
                ctx.fillRect(sx - 3, sy - 1, 6, 2);
                break;
        }
    }
}
