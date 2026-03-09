class Particle {
    constructor(x, y, vx, vy, life, color, size, round, worldX, gravity, type) {
        // worldX = real world position; if set, x is derived from camera each frame
        this.worldX = worldX !== undefined ? worldX : null;
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.life = life;
        this.maxLife = life;
        this.color = color;
        this.size = size;
        this.initialSize = size;
        this.round = round || false;
        this.gravity = gravity !== undefined ? gravity : 300; // default gravity (down)
        this.type = type || 'default'; // particle type for special rendering
    }

    update(dt) {
        if (this.worldX !== null) {
            this.worldX += this.vx * dt;
        } else {
            this.x += this.vx * dt;
        }
        this.y += this.vy * dt;
        this.vy += this.gravity * dt;
        this.life -= dt;

        // Size decay for smoke and flame particles
        if (this.type === 'smoke' || this.type === 'flame') {
            this.size = this.initialSize * (this.life / this.maxLife);
        }
    }

    draw(ctx, camera) {
        const alpha = Math.max(0, this.life / this.maxLife);
        const drawX = this.worldX !== null ? camera.worldToScreenX(this.worldX) : this.x;
        // Skip if off screen
        if (drawX < -50 || drawX > CANVAS_WIDTH + 50) return;

        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.color;

        if (this.type === 'spark') {
            // Draw sparks as streaks/trails
            const prevX = drawX - this.vx * 0.02;
            const prevY = this.y - this.vy * 0.02;
            ctx.strokeStyle = this.color;
            ctx.lineWidth = Math.max(1, this.size * 0.6);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(prevX, prevY);
            ctx.lineTo(drawX, this.y);
            ctx.stroke();
            // Bright tip
            ctx.beginPath();
            ctx.arc(drawX, this.y, this.size * 0.4, 0, Math.PI * 2);
            ctx.fill();
        } else if (this.type === 'speedline') {
            // Draw as elongated streak
            const streakLen = Math.min(25, Math.abs(this.vx) * 0.04);
            ctx.fillRect(drawX - streakLen, this.y - 1, streakLen, 2);
            // Fading tail
            ctx.globalAlpha = alpha * 0.4;
            ctx.fillRect(drawX - streakLen * 1.8, this.y - 0.5, streakLen * 0.8, 1);
        } else if (this.round) {
            ctx.beginPath();
            ctx.arc(drawX, this.y, this.size / 2, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.fillRect(drawX - this.size / 2, this.y - this.size / 2, this.size, this.size);
        }
        ctx.globalAlpha = 1;
    }
}

class ParticleSystem {
    constructor() {
        this.particles = [];
    }

    update(dt) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            this.particles[i].update(dt);
            if (this.particles[i].life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }

    draw(ctx, camera) {
        for (const p of this.particles) {
            p.draw(ctx, camera);
        }
    }

    // Helper: convert screen X to world X using camera
    _toWorldX(screenX, camera) {
        return screenX + camera.x - camera.shakeX;
    }

    spawnDust(screenX, screenY, intensity, camera) {
        const count = intensity || 12;
        const wx = camera ? this._toWorldX(screenX, camera) : null;
        for (let i = 0; i < count; i++) {
            const offsetX = (Math.random() - 0.5) * 40;
            this.particles.push(new Particle(
                screenX + offsetX,
                screenY,
                (Math.random() - 0.5) * 120,
                -Math.random() * 100 - 30,
                0.3 + Math.random() * 0.5,
                COLORS.dust,
                3 + Math.random() * 5,
                true,
                wx !== null ? wx + offsetX : undefined,
                300 // normal gravity
            ));
        }
    }

    spawnLandingImpact(screenX, screenY, fallHeight, camera) {
        const scale = Math.min(3, Math.max(1, fallHeight / 100));
        const count = Math.floor(8 * scale);
        const wx = camera ? this._toWorldX(screenX, camera) : null;
        for (let i = 0; i < count; i++) {
            const offsetX = (Math.random() - 0.5) * 50 * scale;
            this.particles.push(new Particle(
                screenX + offsetX,
                screenY,
                (Math.random() - 0.5) * 150 * scale,
                -Math.random() * 80 * scale - 20,
                0.3 + Math.random() * 0.4,
                COLORS.dust,
                3 + Math.random() * 4 * scale,
                true,
                wx !== null ? wx + offsetX : undefined,
                300
            ));
        }
    }

    spawnCrashSparks(screenX, screenY, camera) {
        const wx = camera ? this._toWorldX(screenX, camera) : null;
        // Sparks with streak trails
        for (let i = 0; i < 30; i++) {
            const color = COLORS.crashSpark[Math.floor(Math.random() * 3)];
            const offsetX = (Math.random() - 0.5) * 20;
            this.particles.push(new Particle(
                screenX + offsetX,
                screenY,
                (Math.random() - 0.5) * 350,
                -Math.random() * 300 - 50,
                0.4 + Math.random() * 0.8,
                color,
                2 + Math.random() * 4,
                false,
                wx !== null ? wx + offsetX : undefined,
                300,
                'spark' // streak rendering
            ));
        }
        // Smoke puffs with size decay
        for (let i = 0; i < 6; i++) {
            const offsetX = (Math.random() - 0.5) * 30;
            this.particles.push(new Particle(
                screenX + offsetX,
                screenY - 5,
                (Math.random() - 0.5) * 60,
                -Math.random() * 50 - 20,
                0.5 + Math.random() * 0.5,
                '#666666',
                8 + Math.random() * 8,
                true,
                wx !== null ? wx + offsetX : undefined,
                -50, // smoke rises slowly
                'smoke'
            ));
        }
    }

    spawnExhaustFlame(screenX, screenY, camera) {
        const wx = camera ? this._toWorldX(screenX, camera) : null;
        for (let i = 0; i < 5; i++) {
            const colors = ['#FF6600', '#FF4400', '#FFAA00', '#FF2200', '#FFCC00'];
            const offsetX = (Math.random() - 0.5) * 4;
            this.particles.push(new Particle(
                screenX + offsetX,
                screenY + (Math.random() - 0.5) * 4,
                -80 - Math.random() * 60,
                (Math.random() - 0.5) * 30,
                0.1 + Math.random() * 0.12,
                colors[Math.floor(Math.random() * colors.length)],
                3 + Math.random() * 4,
                true,
                wx !== null ? wx + offsetX : undefined,
                -200, // flames rise upward
                'flame'
            ));
        }
    }

    spawnSpeedLines(screenX, screenY, camera) {
        const wx = camera ? this._toWorldX(screenX, camera) : null;
        for (let i = 0; i < 3; i++) {
            this.particles.push(new Particle(
                screenX + 20,
                screenY + (Math.random() - 0.5) * 30,
                -200 - Math.random() * 100,
                (Math.random() - 0.5) * 20,
                0.15 + Math.random() * 0.15,
                'rgba(255, 255, 255, 0.7)',
                2,
                false,
                wx !== null ? wx + 20 : undefined,
                0, // no gravity on speed lines
                'speedline'
            ));
        }
    }

    spawnBrakeSmoke(screenX, screenY, camera) {
        const wx = camera ? this._toWorldX(screenX, camera) : null;
        for (let i = 0; i < 2; i++) {
            const offsetX = (Math.random() - 0.5) * 10;
            this.particles.push(new Particle(
                screenX + offsetX,
                screenY - 3,
                (Math.random() - 0.5) * 40 - 20,
                -Math.random() * 30 - 10,
                0.2 + Math.random() * 0.25,
                '#AAAAAA',
                4 + Math.random() * 4,
                true,
                wx !== null ? wx + offsetX : undefined,
                -80, // brake smoke drifts up
                'smoke'
            ));
        }
    }

    spawnMuzzleFlash(screenX, screenY, camera) {
        const wx = camera ? this._toWorldX(screenX, camera) : null;
        for (let i = 0; i < 6; i++) {
            const color = COLORS.muzzleFlash[Math.floor(Math.random() * 3)];
            const offsetX = Math.random() * 10;
            this.particles.push(new Particle(
                screenX + offsetX,
                screenY + (Math.random() - 0.5) * 8,
                100 + Math.random() * 80,
                (Math.random() - 0.5) * 60,
                0.06 + Math.random() * 0.08,
                color,
                2 + Math.random() * 3,
                true,
                wx !== null ? wx + offsetX : undefined,
                50 // very light gravity
            ));
        }
    }

    spawnBloodSplatter(screenX, screenY, camera) {
        const wx = camera ? this._toWorldX(screenX, camera) : null;
        for (let i = 0; i < 15; i++) {
            const color = COLORS.zombieBlood[Math.floor(Math.random() * 3)];
            const offsetX = (Math.random() - 0.5) * 20;
            this.particles.push(new Particle(
                screenX + offsetX,
                screenY + (Math.random() - 0.5) * 10,
                (Math.random() - 0.5) * 250,
                -Math.random() * 200 - 30,
                0.3 + Math.random() * 0.4,
                color,
                2 + Math.random() * 4,
                true,
                wx !== null ? wx + offsetX : undefined,
                400 // blood drops fast
            ));
        }
    }

    spawnRoadDust(screenX, screenY, bikeSpeed, camera) {
        const wx = camera ? this._toWorldX(screenX, camera) : null;
        const intensity = Math.min(1, bikeSpeed / 1200);
        const count = intensity > 0.5 ? 3 : 2;
        for (let i = 0; i < count; i++) {
            const offsetX = (Math.random() - 0.5) * 12;
            this.particles.push(new Particle(
                screenX + offsetX,
                screenY - 1,
                -30 - Math.random() * 40,
                -Math.random() * 15 - 5,
                0.15 + Math.random() * 0.2,
                intensity > 0.7 ? 'rgba(180, 160, 130, 0.4)' : 'rgba(160, 145, 120, 0.25)',
                2 + Math.random() * 3,
                true,
                wx !== null ? wx + offsetX : undefined,
                -30,
                'smoke'
            ));
        }
    }

    spawnExplosion(screenX, screenY, camera) {
        const wx = camera ? this._toWorldX(screenX, camera) : null;
        // Fire burst with streaks
        for (let i = 0; i < 25; i++) {
            const colors = ['#FF4400', '#FF6600', '#FFAA00', '#FF2200', '#FFCC00'];
            const color = colors[Math.floor(Math.random() * colors.length)];
            const angle = Math.random() * Math.PI * 2;
            const speed = 100 + Math.random() * 250;
            const offsetX = (Math.random() - 0.5) * 10;
            this.particles.push(new Particle(
                screenX + offsetX,
                screenY + (Math.random() - 0.5) * 10,
                Math.cos(angle) * speed,
                Math.sin(angle) * speed - 50,
                0.3 + Math.random() * 0.5,
                color,
                3 + Math.random() * 5,
                true,
                wx !== null ? wx + offsetX : undefined,
                150, // lighter gravity for explosion particles
                'spark'
            ));
        }
        // Smoke puffs that rise and shrink
        for (let i = 0; i < 8; i++) {
            const offsetX = (Math.random() - 0.5) * 20;
            this.particles.push(new Particle(
                screenX + offsetX,
                screenY - 5,
                (Math.random() - 0.5) * 80,
                -Math.random() * 60 - 20,
                0.5 + Math.random() * 0.5,
                '#666666',
                8 + Math.random() * 8,
                true,
                wx !== null ? wx + offsetX : undefined,
                -100, // smoke rises
                'smoke'
            ));
        }
    }
}
