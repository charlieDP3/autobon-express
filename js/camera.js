class Camera {
    constructor() {
        this.x = 0;
        this.y = 0;
        this.shakeX = 0;
        this.shakeY = 0;
        this.shakeIntensity = 0;

        // Zoom
        this.zoom = 1.0;
        this.zoomTarget = 1.0;
        this.zoomIndex = 0;
        this.zoomLevels = [1.0, 1.3, 0.75];
        this.zoomNames = ['NORMAL', 'CLOSE', 'WIDE'];
    }

    update(bike, dt) {
        const leadDir = bike.vx >= 0 ? CAMERA_LEAD_X : (1 - CAMERA_LEAD_X);
        const targetX = bike.x - CANVAS_WIDTH * leadDir;
        const targetY = Math.min(0, bike.worldY - CANVAS_HEIGHT * 0.4);

        const dx = targetX - this.x;

        // Scale lerp speed based on how fast the bike is moving — faster bike = faster camera
        const speedLerp = Math.min(200, Math.max(CAMERA_LERP, CAMERA_LERP + bike.vx * 0.005));
        this.x += dx * speedLerp * dt;

        // Hard clamp: never let bike go past 75% of screen width or behind 10%
        const bikeScreenX = bike.x - this.x;
        if (bikeScreenX > CANVAS_WIDTH * 0.75) {
            this.x = bike.x - CANVAS_WIDTH * 0.75;
        } else if (bikeScreenX < CANVAS_WIDTH * 0.1) {
            this.x = bike.x - CANVAS_WIDTH * 0.1;
        }

        this.y += (targetY - this.y) * CAMERA_LERP * dt;

        // Smooth zoom transition
        if (this.zoom !== this.zoomTarget) {
            this.zoom += (this.zoomTarget - this.zoom) * 5 * dt;
            if (Math.abs(this.zoom - this.zoomTarget) < 0.005) {
                this.zoom = this.zoomTarget;
            }
        }

        if (this.shakeIntensity > 0.5) {
            this.shakeX = (Math.random() - 0.5) * this.shakeIntensity;
            this.shakeY = (Math.random() - 0.5) * this.shakeIntensity;
            this.shakeIntensity *= 0.9;
        } else {
            this.shakeX = 0;
            this.shakeY = 0;
            this.shakeIntensity = 0;
        }
    }

    applyTransform(ctx) {
        ctx.translate(-this.x + this.shakeX, this.shakeY);
    }

    worldToScreenX(worldX) {
        return worldX - this.x + this.shakeX;
    }

    worldToScreenY(worldY) {
        // Offset by 2*WHEEL_RADIUS so the bottom of the wheels sits on the road
        return GROUND_SCREEN_Y - worldY - WHEEL_RADIUS * 2;
    }

    cycleZoom() {
        this.zoomIndex = (this.zoomIndex + 1) % this.zoomLevels.length;
        this.zoomTarget = this.zoomLevels[this.zoomIndex];
        return this.zoomNames[this.zoomIndex];
    }

    applyZoom(ctx, focalX, focalY) {
        if (this.zoom !== 1) {
            ctx.translate(focalX, focalY);
            ctx.scale(this.zoom, this.zoom);
            ctx.translate(-focalX, -focalY);
        }
    }

    triggerShake(intensity) {
        this.shakeIntensity = intensity;
    }
}
