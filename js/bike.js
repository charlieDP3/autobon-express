class Bike {
    constructor(config, gunId, mapMode, styleOpts) {
        this.config = config || BIKES.ninja400;
        this.gunId = gunId || null;
        this.mapMode = mapMode || 'street';
        this.styleOpts = styleOpts || {};
        this.helmetStyle = this.styleOpts.helmet || 'sport';
        this.suitColor = this.styleOpts.suitColor || COLORS.riderSuit;
        this.gloveColor = this.styleOpts.gloveColor || COLORS.riderGloves;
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
        this.canTrick = true;
        this.isCar = false;
        this.maxHealth = config.health || 3;
        this.health = this.maxHealth;
        this.invulnTimer = 0;
        this.activeTrick = null;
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
        this.barspinAngle = 0;
        this.suspFront = 0;
        this.suspRear = 0;
        this.suspVelFront = 0;
        this.suspVelRear = 0;
        this.health = this.maxHealth;
        this.invulnTimer = 0;
    }

    draw(ctx, camera) {
        const screenX = camera.worldToScreenX(this.x);
        const screenY = camera.worldToScreenY(this.worldY);

        ctx.save();
        ctx.translate(screenX, screenY);
        ctx.rotate(-this.angle);
        if (this.vx < 0) ctx.scale(-1, 1);

        // Wheels stay at ground level — not affected by suspension
        this.drawWheels(ctx);

        // Body moves with suspension: drops when compressed, rises when extended
        const sf = this.suspFront || 0;
        const sr = this.suspRear || 0;
        const bodyDrop = (sf + sr) / 2 * 1.5;    // average compression → vertical shift
        const suspTilt = (sf - sr) * 0.006;       // differential → pitch (nose-down when front compresses)

        ctx.save();
        ctx.translate(0, bodyDrop);
        ctx.rotate(suspTilt);

        this.drawSwingarm(ctx);
        this.drawChain(ctx);
        this.drawEngine(ctx);
        this.drawFrame(ctx);
        this.drawFairing(ctx);
        this.drawExhaust(ctx);
        this.drawFork(ctx);
        this.drawHandlebars(ctx);
        this.drawSeat(ctx);
        this.drawTankCap(ctx);
        this.drawRider(ctx);
        this.drawGun(ctx);

        ctx.restore();
        ctx.restore();
    }

    drawWheels(ctx) {
        const rearX = -WHEELBASE / 2;
        const frontX = WHEELBASE / 2;
        const axleY = WHEEL_RADIUS;
        const tireStyle = this.styleOpts.tireStyle || 'sport';
        const rimStyle = this.styleOpts.rimStyle || 'spoke';
        const rimColor = this.styleOpts.rimColor || COLORS.bikeRim;

        [rearX, frontX].forEach((wx, i) => {
            // Tire — style varies
            ctx.beginPath();
            ctx.arc(wx, axleY, WHEEL_RADIUS, 0, Math.PI * 2);
            ctx.fillStyle = COLORS.bikeWheelFill;
            ctx.fill();

            if (tireStyle === 'whitewall') {
                ctx.strokeStyle = COLORS.bikeTire;
                ctx.lineWidth = 5;
                ctx.stroke();
                ctx.strokeStyle = '#EEEEEE';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(wx, axleY, WHEEL_RADIUS - 1, 0, Math.PI * 2);
                ctx.stroke();
            } else if (tireStyle === 'offroad') {
                ctx.strokeStyle = COLORS.bikeTire;
                ctx.lineWidth = 6;
                ctx.stroke();
                // Knobby tread
                ctx.strokeStyle = '#2A2A2A';
                ctx.lineWidth = 2;
                for (let t = 0; t < 12; t++) {
                    const ta = this.wheelRotation + (t * Math.PI * 2 / 12);
                    ctx.beginPath();
                    ctx.moveTo(wx + Math.cos(ta) * (WHEEL_RADIUS - 2), axleY + Math.sin(ta) * (WHEEL_RADIUS - 2));
                    ctx.lineTo(wx + Math.cos(ta) * (WHEEL_RADIUS + 1), axleY + Math.sin(ta) * (WHEEL_RADIUS + 1));
                    ctx.stroke();
                }
            } else if (tireStyle === 'slick') {
                ctx.strokeStyle = '#111111';
                ctx.lineWidth = 5;
                ctx.stroke();
            } else if (tireStyle === 'colored') {
                ctx.strokeStyle = rimColor;
                ctx.lineWidth = 5;
                ctx.stroke();
            } else if (tireStyle === 'glow') {
                ctx.strokeStyle = COLORS.bikeTire;
                ctx.lineWidth = 5;
                ctx.stroke();
                ctx.shadowColor = rimColor;
                ctx.shadowBlur = 8;
                ctx.strokeStyle = rimColor;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.arc(wx, axleY, WHEEL_RADIUS + 1, 0, Math.PI * 2);
                ctx.stroke();
                ctx.shadowBlur = 0;
            } else if (tireStyle === 'racing') {
                ctx.fillStyle = '#111111';
                ctx.beginPath(); ctx.arc(wx, axleY, WHEEL_RADIUS, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#CC0000';
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(wx, axleY, WHEEL_RADIUS - 2, 0, Math.PI * 2); ctx.stroke();
            } else if (tireStyle === 'mud') {
                ctx.fillStyle = '#3A2810';
                ctx.beginPath(); ctx.arc(wx, axleY, WHEEL_RADIUS, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#5A4020';
                for (let m = 0; m < 8; m++) {
                    const a = m * Math.PI / 4;
                    ctx.fillRect(wx + Math.cos(a) * (WHEEL_RADIUS - 4) - 2, axleY + Math.sin(a) * (WHEEL_RADIUS - 4) - 2, 4, 4);
                }
            } else if (tireStyle === 'neon') {
                ctx.fillStyle = '#111111';
                ctx.beginPath(); ctx.arc(wx, axleY, WHEEL_RADIUS, 0, Math.PI * 2); ctx.fill();
                ctx.save();
                ctx.shadowColor = rimColor || '#00FF00';
                ctx.shadowBlur = 8;
                ctx.strokeStyle = rimColor || '#00FF00';
                ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.arc(wx, axleY, WHEEL_RADIUS, 0, Math.PI * 2); ctx.stroke();
                ctx.restore();
            } else if (tireStyle === 'camo') {
                ctx.fillStyle = '#556B2F';
                ctx.beginPath(); ctx.arc(wx, axleY, WHEEL_RADIUS, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#8B7355';
                for (let c = 0; c < 6; c++) {
                    const a = c * Math.PI / 3;
                    ctx.beginPath(); ctx.arc(wx + Math.cos(a) * (WHEEL_RADIUS / 2), axleY + Math.sin(a) * (WHEEL_RADIUS / 2), 4, 0, Math.PI * 2); ctx.fill();
                }
            } else if (tireStyle === 'chrome') {
                ctx.fillStyle = '#C0C0C0';
                ctx.beginPath(); ctx.arc(wx, axleY, WHEEL_RADIUS, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#FFFFFF';
                ctx.beginPath(); ctx.arc(wx - 2, axleY - 2, WHEEL_RADIUS / 3, 0, Math.PI * 2); ctx.fill();
            } else if (tireStyle === 'vintage') {
                ctx.fillStyle = '#D2B48C';
                ctx.beginPath(); ctx.arc(wx, axleY, WHEEL_RADIUS, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#C0A060';
                ctx.lineWidth = 1;
                ctx.beginPath(); ctx.arc(wx, axleY, WHEEL_RADIUS - 3, 0, Math.PI * 2); ctx.stroke();
            } else if (tireStyle === 'winter') {
                ctx.fillStyle = '#CCDDFF';
                ctx.beginPath(); ctx.arc(wx, axleY, WHEEL_RADIUS, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#FFFFFF';
                for (let s = 0; s < 12; s++) {
                    const a = s * Math.PI / 6;
                    ctx.beginPath(); ctx.arc(wx + Math.cos(a) * (WHEEL_RADIUS - 2), axleY + Math.sin(a) * (WHEEL_RADIUS - 2), 1, 0, Math.PI * 2); ctx.fill();
                }
            } else if (tireStyle === 'drag') {
                ctx.fillStyle = '#111111';
                ctx.beginPath(); ctx.ellipse(wx, axleY, WHEEL_RADIUS * 1.3, WHEEL_RADIUS, 0, 0, Math.PI * 2); ctx.fill();
            } else if (tireStyle === 'balloon') {
                ctx.fillStyle = '#222222';
                ctx.beginPath(); ctx.arc(wx, axleY, WHEEL_RADIUS * 1.15, 0, Math.PI * 2); ctx.fill();
            } else if (tireStyle === 'dot') {
                ctx.fillStyle = '#111111';
                ctx.beginPath(); ctx.arc(wx, axleY, WHEEL_RADIUS, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#FFFFFF';
                for (let d = 0; d < 10; d++) {
                    const a = d * Math.PI / 5;
                    ctx.beginPath(); ctx.arc(wx + Math.cos(a) * (WHEEL_RADIUS - 3), axleY + Math.sin(a) * (WHEEL_RADIUS - 3), 1.5, 0, Math.PI * 2); ctx.fill();
                }
            } else {
                // sport (default)
                ctx.strokeStyle = COLORS.bikeTire;
                ctx.lineWidth = 5;
                ctx.stroke();
            }

            // Rim circle
            ctx.beginPath();
            ctx.arc(wx, axleY, WHEEL_RADIUS - 5, 0, Math.PI * 2);
            ctx.strokeStyle = rimColor;
            ctx.lineWidth = 2;
            ctx.stroke();

            // Rim spokes — style varies
            ctx.strokeStyle = rimColor;
            if (rimStyle === 'mesh') {
                ctx.lineWidth = 1;
                for (let s = 0; s < 12; s++) {
                    const a = this.wheelRotation + (s * Math.PI * 2 / 12);
                    ctx.beginPath();
                    ctx.moveTo(wx + Math.cos(a) * 4, axleY + Math.sin(a) * 4);
                    ctx.lineTo(wx + Math.cos(a) * (WHEEL_RADIUS - 6), axleY + Math.sin(a) * (WHEEL_RADIUS - 6));
                    ctx.stroke();
                }
            } else if (rimStyle === 'solid') {
                ctx.beginPath();
                ctx.arc(wx, axleY, WHEEL_RADIUS - 6, 0, Math.PI * 2);
                ctx.fillStyle = rimColor;
                ctx.fill();
            } else if (rimStyle === 'star') {
                ctx.lineWidth = 3;
                for (let s = 0; s < 5; s++) {
                    const a = this.wheelRotation + (s * Math.PI * 2 / 5);
                    const a2 = this.wheelRotation + ((s + 2) * Math.PI * 2 / 5);
                    ctx.beginPath();
                    ctx.moveTo(wx + Math.cos(a) * (WHEEL_RADIUS - 6), axleY + Math.sin(a) * (WHEEL_RADIUS - 6));
                    ctx.lineTo(wx + Math.cos(a2) * (WHEEL_RADIUS - 6), axleY + Math.sin(a2) * (WHEEL_RADIUS - 6));
                    ctx.stroke();
                }
            } else if (rimStyle === 'chrome') {
                ctx.lineWidth = 3;
                ctx.strokeStyle = '#DDDDDD';
                for (let s = 0; s < 3; s++) {
                    const a = this.wheelRotation + (s * Math.PI * 2 / 3);
                    ctx.beginPath();
                    ctx.moveTo(wx + Math.cos(a) * 5, axleY + Math.sin(a) * 5);
                    ctx.lineTo(wx + Math.cos(a) * (WHEEL_RADIUS - 6), axleY + Math.sin(a) * (WHEEL_RADIUS - 6));
                    ctx.stroke();
                }
                // Chrome highlight
                ctx.fillStyle = 'rgba(255,255,255,0.3)';
                ctx.beginPath();
                ctx.arc(wx - 3, axleY - 3, 5, 0, Math.PI * 2);
                ctx.fill();
            } else if (rimStyle === 'carbon') {
                ctx.lineWidth = 2.5;
                ctx.strokeStyle = '#333333';
                for (let s = 0; s < 5; s++) {
                    const a = this.wheelRotation + (s * Math.PI * 2 / 5);
                    ctx.beginPath();
                    ctx.moveTo(wx + Math.cos(a) * 4, axleY + Math.sin(a) * 4);
                    ctx.lineTo(wx + Math.cos(a) * (WHEEL_RADIUS - 6), axleY + Math.sin(a) * (WHEEL_RADIUS - 6));
                    ctx.stroke();
                }
                // Carbon texture overlay
                ctx.fillStyle = 'rgba(0,0,0,0.15)';
                ctx.beginPath();
                ctx.arc(wx, axleY, WHEEL_RADIUS - 6, 0, Math.PI * 2);
                ctx.fill();
            } else if (rimStyle === 'turbine') {
                ctx.strokeStyle = rimColor; ctx.lineWidth = 2;
                const ir = WHEEL_RADIUS - 6;
                for (let t = 0; t < 6; t++) {
                    const a = this.wheelRotation + t * Math.PI / 3;
                    ctx.beginPath();
                    ctx.moveTo(wx, axleY);
                    ctx.quadraticCurveTo(wx + Math.cos(a + 0.3) * ir * 0.7, axleY + Math.sin(a + 0.3) * ir * 0.7, wx + Math.cos(a) * ir, axleY + Math.sin(a) * ir);
                    ctx.stroke();
                }
            } else if (rimStyle === 'deep') {
                const ir = WHEEL_RADIUS - 6;
                ctx.fillStyle = rimColor; ctx.globalAlpha = 0.3;
                ctx.beginPath(); ctx.arc(wx, axleY, ir, 0, Math.PI * 2); ctx.fill();
                ctx.globalAlpha = 1;
                ctx.strokeStyle = rimColor; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.arc(wx, axleY, ir, 0, Math.PI * 2); ctx.stroke();
                ctx.fillStyle = rimColor;
                ctx.beginPath(); ctx.arc(wx, axleY, 3, 0, Math.PI * 2); ctx.fill();
            } else if (rimStyle === 'wire') {
                const ir = WHEEL_RADIUS - 6;
                ctx.strokeStyle = rimColor; ctx.lineWidth = 0.5;
                for (let w = 0; w < 16; w++) {
                    const a = this.wheelRotation + w * Math.PI / 8;
                    ctx.beginPath(); ctx.moveTo(wx, axleY); ctx.lineTo(wx + Math.cos(a) * ir, axleY + Math.sin(a) * ir); ctx.stroke();
                }
            } else if (rimStyle === 'petal') {
                const ir = WHEEL_RADIUS - 6;
                ctx.fillStyle = rimColor;
                for (let p = 0; p < 6; p++) {
                    const a = this.wheelRotation + p * Math.PI / 3;
                    ctx.beginPath();
                    ctx.ellipse(wx + Math.cos(a) * ir * 0.5, axleY + Math.sin(a) * ir * 0.5, ir * 0.3, ir * 0.15, a, 0, Math.PI * 2);
                    ctx.fill();
                }
            } else if (rimStyle === 'multi') {
                const ir = WHEEL_RADIUS - 6;
                ctx.strokeStyle = rimColor; ctx.lineWidth = 1;
                for (let m = 0; m < 12; m++) {
                    const a = this.wheelRotation + m * Math.PI / 6;
                    ctx.beginPath(); ctx.moveTo(wx, axleY); ctx.lineTo(wx + Math.cos(a) * ir, axleY + Math.sin(a) * ir); ctx.stroke();
                }
            } else if (rimStyle === 'directional') {
                const ir = WHEEL_RADIUS - 6;
                ctx.strokeStyle = rimColor; ctx.lineWidth = 1.5;
                for (let d = 0; d < 5; d++) {
                    const a = this.wheelRotation + d * Math.PI * 2 / 5;
                    ctx.beginPath();
                    ctx.moveTo(wx, axleY);
                    ctx.quadraticCurveTo(wx + Math.cos(a + 0.5) * ir * 0.6, axleY + Math.sin(a + 0.5) * ir * 0.6, wx + Math.cos(a) * ir, axleY + Math.sin(a) * ir);
                    ctx.stroke();
                }
            } else if (rimStyle === 'retro') {
                const ir = WHEEL_RADIUS - 6;
                ctx.fillStyle = rimColor;
                ctx.beginPath(); ctx.arc(wx, axleY, ir, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#333'; ctx.lineWidth = 1;
                ctx.beginPath(); ctx.arc(wx, axleY, ir * 0.7, 0, Math.PI * 2); ctx.stroke();
                ctx.beginPath(); ctx.arc(wx, axleY, ir * 0.4, 0, Math.PI * 2); ctx.stroke();
            } else if (rimStyle === 'split') {
                const ir = WHEEL_RADIUS - 6;
                ctx.strokeStyle = rimColor; ctx.lineWidth = 2;
                for (let s = 0; s < 5; s++) {
                    const a = this.wheelRotation + s * Math.PI * 2 / 5;
                    ctx.beginPath(); ctx.moveTo(wx, axleY);
                    ctx.lineTo(wx + Math.cos(a - 0.15) * ir, axleY + Math.sin(a - 0.15) * ir);
                    ctx.stroke();
                    ctx.beginPath(); ctx.moveTo(wx, axleY);
                    ctx.lineTo(wx + Math.cos(a + 0.15) * ir, axleY + Math.sin(a + 0.15) * ir);
                    ctx.stroke();
                }
            } else if (rimStyle === 'forged') {
                const ir = WHEEL_RADIUS - 6;
                ctx.strokeStyle = rimColor; ctx.lineWidth = 3;
                for (let f = 0; f < 7; f++) {
                    const a = this.wheelRotation + f * Math.PI * 2 / 7;
                    ctx.beginPath(); ctx.moveTo(wx, axleY); ctx.lineTo(wx + Math.cos(a) * ir, axleY + Math.sin(a) * ir); ctx.stroke();
                }
            } else if (rimStyle === 'beadlock') {
                const ir = WHEEL_RADIUS - 6;
                ctx.strokeStyle = rimColor; ctx.lineWidth = 1.5;
                for (let b = 0; b < 5; b++) {
                    const a = this.wheelRotation + b * Math.PI * 2 / 5;
                    ctx.beginPath(); ctx.moveTo(wx, axleY); ctx.lineTo(wx + Math.cos(a) * ir, axleY + Math.sin(a) * ir); ctx.stroke();
                }
                ctx.strokeStyle = rimColor; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(wx, axleY, ir, 0, Math.PI * 2); ctx.stroke();
                ctx.fillStyle = rimColor;
                for (let b = 0; b < 12; b++) {
                    const a = this.wheelRotation + b * Math.PI / 6;
                    ctx.beginPath(); ctx.arc(wx + Math.cos(a) * ir, axleY + Math.sin(a) * ir, 1.5, 0, Math.PI * 2); ctx.fill();
                }
            } else {
                // spoke (default Y-spokes)
                ctx.lineWidth = 2.5;
                for (let s = 0; s < 5; s++) {
                    const a = this.wheelRotation + (s * Math.PI * 2 / 5);
                    ctx.beginPath();
                    ctx.moveTo(wx + Math.cos(a) * 4, axleY + Math.sin(a) * 4);
                    ctx.lineTo(wx + Math.cos(a) * (WHEEL_RADIUS - 6), axleY + Math.sin(a) * (WHEEL_RADIUS - 6));
                    ctx.stroke();
                    const splitAngle = 0.3;
                    ctx.beginPath();
                    ctx.moveTo(wx + Math.cos(a) * (WHEEL_RADIUS - 10), axleY + Math.sin(a) * (WHEEL_RADIUS - 10));
                    ctx.lineTo(wx + Math.cos(a + splitAngle) * (WHEEL_RADIUS - 6), axleY + Math.sin(a + splitAngle) * (WHEEL_RADIUS - 6));
                    ctx.stroke();
                }
            }

            // Hub
            ctx.beginPath();
            ctx.arc(wx, axleY, 4, 0, Math.PI * 2);
            ctx.fillStyle = rimColor;
            ctx.fill();

            // Brake disc with rotor texture
            ctx.beginPath();
            ctx.arc(wx, axleY, 10, 0, Math.PI * 2);
            ctx.strokeStyle = '#999999';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            // Rotor ventilation slots
            ctx.strokeStyle = 'rgba(120, 120, 120, 0.4)';
            ctx.lineWidth = 0.5;
            for (let r = 0; r < 8; r++) {
                const ra = this.wheelRotation + r * Math.PI / 4;
                ctx.beginPath();
                ctx.moveTo(wx + Math.cos(ra) * 6, axleY + Math.sin(ra) * 6);
                ctx.lineTo(wx + Math.cos(ra) * 9, axleY + Math.sin(ra) * 9);
                ctx.stroke();
            }
            // Heat scoring marks on rotor surface
            ctx.strokeStyle = 'rgba(150, 130, 110, 0.15)';
            ctx.lineWidth = 0.3;
            ctx.beginPath();
            ctx.arc(wx, axleY, 8, 0, Math.PI * 2);
            ctx.stroke();

            // Brake caliper with detail
            const caliperX = i === 0 ? wx + 8 : wx - 8;
            ctx.fillStyle = '#CC2222';
            ctx.fillRect(caliperX - 3, axleY - 4, 6, 8);
            ctx.fillStyle = '#AA1111';
            ctx.fillRect(caliperX - 2, axleY - 3, 4, 6);
            // Caliper bolt detail
            ctx.fillStyle = '#888888';
            ctx.beginPath();
            ctx.arc(caliperX, axleY - 2, 0.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(caliperX, axleY + 2, 0.8, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    drawSwingarm(ctx) {
        const rearX = -WHEELBASE / 2;
        const axleY = WHEEL_RADIUS;
        const pivotX = -5;
        const pivotY = 5;

        // --- Swingarm arm ---
        // Main arm with gradient effect
        ctx.strokeStyle = '#4a4a4a';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY);
        ctx.lineTo(rearX, axleY);
        ctx.stroke();

        // Top highlight (metallic sheen)
        ctx.strokeStyle = '#6a6a6a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY - 1.5);
        ctx.lineTo(rearX, axleY - 1.5);
        ctx.stroke();

        // Bottom shadow
        ctx.strokeStyle = '#333333';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY + 2);
        ctx.lineTo(rearX, axleY + 2);
        ctx.stroke();

        // Pivot bolt
        ctx.fillStyle = '#777777';
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#555555';
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#888888';
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, 0.8, 0, Math.PI * 2);
        ctx.fill();

        // Axle nut at rear wheel
        ctx.fillStyle = '#777777';
        ctx.beginPath();
        ctx.arc(rearX, axleY, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#555555';
        ctx.beginPath();
        ctx.arc(rearX, axleY, 1.5, 0, Math.PI * 2);
        ctx.fill();
    }

    drawChain(ctx) {
        const rearX = -WHEELBASE / 2;
        const axleY = WHEEL_RADIUS;
        const frontSprocketX = -5;
        const frontSprocketY = 14;

        // Rear sprocket
        ctx.beginPath();
        ctx.arc(rearX, axleY, 7, 0, Math.PI * 2);
        ctx.strokeStyle = '#555555';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(rearX, axleY, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#666666';
        ctx.fill();

        // Front sprocket
        ctx.beginPath();
        ctx.arc(frontSprocketX, frontSprocketY, 5, 0, Math.PI * 2);
        ctx.strokeStyle = '#555555';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Chain — top and bottom runs
        ctx.strokeStyle = '#444444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(rearX, axleY - 7);
        ctx.lineTo(frontSprocketX, frontSprocketY - 5);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(rearX, axleY + 7);
        ctx.lineTo(frontSprocketX, frontSprocketY + 5);
        ctx.stroke();

        // Chain highlight
        ctx.strokeStyle = '#666666';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(rearX, axleY - 6);
        ctx.lineTo(frontSprocketX, frontSprocketY - 4);
        ctx.stroke();
    }

    drawEngine(ctx) {
        // Engine block
        ctx.fillStyle = '#444444';
        ctx.beginPath();
        ctx.moveTo(-12, 2);
        ctx.lineTo(8, 2);
        ctx.lineTo(10, 15);
        ctx.lineTo(-10, 18);
        ctx.lineTo(-15, 10);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#333333';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Engine casting texture — subtle surface grain
        ctx.fillStyle = 'rgba(80, 80, 80, 0.3)';
        for (let i = 0; i < 8; i++) {
            const tx = -10 + (i * 2.7) % 16;
            const ty = 4 + (i * 3.3) % 12;
            ctx.fillRect(tx, ty, 1, 1);
        }

        // Engine fins
        ctx.strokeStyle = '#555555';
        ctx.lineWidth = 1;
        for (let i = 0; i < 4; i++) {
            const y = 5 + i * 3.5;
            ctx.beginPath();
            ctx.moveTo(-12, y);
            ctx.lineTo(6, y);
            ctx.stroke();
        }

        // Cylinder head bolts
        ctx.fillStyle = '#666666';
        ctx.beginPath(); ctx.arc(-8, 6, 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(4, 6, 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(-6, 14, 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(6, 12, 1.5, 0, Math.PI * 2); ctx.fill();
        // Bolt socket detail
        ctx.fillStyle = '#333333';
        ctx.beginPath(); ctx.arc(-8, 6, 0.7, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(4, 6, 0.7, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(-6, 14, 0.7, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(6, 12, 0.7, 0, Math.PI * 2); ctx.fill();

        // Oil pan seam line
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(-10, 16);
        ctx.lineTo(8, 14);
        ctx.stroke();

        // Heat discoloration (warm tint near exhaust port)
        ctx.fillStyle = 'rgba(120, 80, 40, 0.12)';
        ctx.beginPath();
        ctx.ellipse(-8, 15, 6, 4, 0, 0, Math.PI * 2);
        ctx.fill();

        // Oil drip stain
        ctx.fillStyle = 'rgba(20, 15, 10, 0.2)';
        ctx.beginPath();
        ctx.ellipse(-2, 17, 3, 1.5, 0.2, 0, Math.PI * 2);
        ctx.fill();

        // Clutch cover (right side of engine)
        ctx.fillStyle = '#505050';
        ctx.beginPath();
        ctx.arc(6, 12, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3A3A3A';
        ctx.lineWidth = 0.8;
        ctx.stroke();
        // Clutch cover bolts
        ctx.fillStyle = '#666666';
        const cbAngles = [0, Math.PI * 0.67, Math.PI * 1.33];
        for (const a of cbAngles) {
            ctx.beginPath();
            ctx.arc(6 + Math.cos(a) * 3.5, 12 + Math.sin(a) * 3.5, 0.8, 0, Math.PI * 2);
            ctx.fill();
        }

        // Sprocket cover (near rear chain)
        ctx.fillStyle = '#3A3A3A';
        ctx.beginPath();
        ctx.moveTo(-14, 8);
        ctx.quadraticCurveTo(-18, 10, -20, 14);
        ctx.lineTo(-16, 16);
        ctx.quadraticCurveTo(-14, 12, -12, 10);
        ctx.closePath();
        ctx.fill();
    }

    drawFrame(ctx) {
        const secondaryColor = this.styleOpts.secondaryColor || null;

        // Main frame (hidden mostly by fairing)
        ctx.strokeStyle = secondaryColor || '#333333';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';

        // Backbone
        ctx.beginPath();
        ctx.moveTo(-5, 5);
        ctx.lineTo(5, -15);
        ctx.lineTo(WHEELBASE / 2 - 8, -28);
        ctx.stroke();

        // Subframe (behind seat)
        ctx.strokeStyle = '#333333';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-5, 5);
        ctx.lineTo(-20, -8);
        ctx.stroke();

        // Brake line (thin cable from handlebar area to front wheel)
        ctx.strokeStyle = '#666666';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(WHEELBASE / 2 - 5, -25);
        ctx.quadraticCurveTo(WHEELBASE / 2 + 2, -10, WHEELBASE / 2, WHEEL_RADIUS - 5);
        ctx.stroke();

        // Rear brake line
        ctx.beginPath();
        ctx.moveTo(-5, 5);
        ctx.quadraticCurveTo(-15, 10, -WHEELBASE / 2 + 5, WHEEL_RADIUS - 5);
        ctx.stroke();

        // Foot peg brackets
        ctx.fillStyle = '#444444';
        ctx.fillRect(-2, 10, 8, 3);
        // Foot peg
        ctx.fillStyle = '#555555';
        ctx.fillRect(0, 13, 5, 2);
        // Peg grip texture
        ctx.strokeStyle = '#666666';
        ctx.lineWidth = 0.5;
        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(1 + i * 1.5, 13);
            ctx.lineTo(1 + i * 1.5, 15);
            ctx.stroke();
        }

        // Radiator (between engine and front wheel)
        ctx.fillStyle = '#2A2A2A';
        ctx.fillRect(12, 0, 8, 12);
        // Radiator fins
        ctx.strokeStyle = '#444444';
        ctx.lineWidth = 0.5;
        for (let i = 0; i < 7; i++) {
            ctx.beginPath();
            ctx.moveTo(12, 1 + i * 1.7);
            ctx.lineTo(20, 1 + i * 1.7);
            ctx.stroke();
        }
        // Radiator frame
        ctx.strokeStyle = '#1A1A1A';
        ctx.lineWidth = 1;
        ctx.strokeRect(12, 0, 8, 12);
        // Radiator hose (from engine to radiator)
        ctx.strokeStyle = '#222222';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(8, 4);
        ctx.quadraticCurveTo(10, 2, 12, 3);
        ctx.stroke();
    }

    drawFairing(ctx) {
        const frontX = WHEELBASE / 2;
        const secondaryColor = this.styleOpts.secondaryColor || null;

        // Main fairing body - sleek Ninja shape
        ctx.fillStyle = this.config.frameColor;
        ctx.beginPath();
        ctx.moveTo(-18, -8);
        ctx.quadraticCurveTo(-10, -25, 5, -28);
        ctx.lineTo(frontX - 5, -32);
        ctx.quadraticCurveTo(frontX + 5, -30, frontX + 2, -20);
        ctx.lineTo(frontX - 5, -12);
        ctx.lineTo(8, -2);
        ctx.lineTo(-12, 0);
        ctx.closePath();
        ctx.fill();

        // Secondary color lower fairing panel
        if (secondaryColor) {
            ctx.fillStyle = secondaryColor;
            ctx.beginPath();
            ctx.moveTo(-12, 0);
            ctx.lineTo(8, -2);
            ctx.lineTo(frontX - 5, -12);
            ctx.lineTo(frontX - 8, -5);
            ctx.lineTo(5, 2);
            ctx.lineTo(-10, 3);
            ctx.closePath();
            ctx.fill();
        }

        // Fairing accent stripe (black)
        ctx.fillStyle = COLORS.bikeAccent;
        ctx.beginPath();
        ctx.moveTo(-10, -5);
        ctx.quadraticCurveTo(0, -18, 15, -22);
        ctx.lineTo(frontX - 8, -25);
        ctx.quadraticCurveTo(frontX - 5, -20, frontX - 8, -15);
        ctx.lineTo(5, -5);
        ctx.closePath();
        ctx.fill();

        // Fairing highlight (top edge reflection)
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-14, -8);
        ctx.quadraticCurveTo(-5, -25, 5, -27);
        ctx.lineTo(frontX - 6, -31);
        ctx.stroke();

        // Windscreen
        ctx.fillStyle = 'rgba(150, 200, 255, 0.4)';
        ctx.strokeStyle = 'rgba(200, 230, 255, 0.6)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(frontX - 5, -32);
        ctx.quadraticCurveTo(frontX, -40, frontX + 5, -38);
        ctx.quadraticCurveTo(frontX + 8, -34, frontX + 2, -28);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Windscreen reflection streak
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(frontX - 2, -35);
        ctx.lineTo(frontX + 2, -32);
        ctx.stroke();

        // Headlight
        ctx.fillStyle = '#FFFFCC';
        ctx.beginPath();
        ctx.ellipse(frontX, -26, 5, 3, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#DDDDAA';
        ctx.lineWidth = 1;
        ctx.stroke();
        // Headlight inner bulb
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(frontX + 1, -26, 1.5, 0, Math.PI * 2);
        ctx.fill();

        // Brand accent area (secondary color if set)
        ctx.fillStyle = secondaryColor || this.config.accentColor;
        ctx.fillRect(0, -20, 14, 5);

        // Panel line (thin dark stroke along fairing contour)
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-14, -3);
        ctx.quadraticCurveTo(0, -16, 15, -19);
        ctx.lineTo(frontX - 6, -22);
        ctx.stroke();

        // Second panel line (lower)
        ctx.beginPath();
        ctx.moveTo(-10, 1);
        ctx.quadraticCurveTo(0, -5, 10, -6);
        ctx.stroke();

        // Air intake scoop
        ctx.fillStyle = '#222222';
        ctx.beginPath();
        ctx.moveTo(frontX - 15, -8);
        ctx.lineTo(frontX - 5, -10);
        ctx.lineTo(frontX - 3, -5);
        ctx.lineTo(frontX - 12, -4);
        ctx.closePath();
        ctx.fill();
        // Intake mesh detail
        ctx.strokeStyle = '#333333';
        ctx.lineWidth = 0.5;
        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(frontX - 13 + i * 3, -8);
            ctx.lineTo(frontX - 11 + i * 3, -5);
            ctx.stroke();
        }

        // Vent slits behind intake
        ctx.strokeStyle = '#333333';
        ctx.lineWidth = 1;
        for (let i = 0; i < 3; i++) {
            const vx = frontX - 18 - i * 5;
            ctx.beginPath();
            ctx.moveTo(vx, -6);
            ctx.lineTo(vx + 3, -9);
            ctx.stroke();
        }

        // Carbon fiber texture on accent stripe area
        ctx.save();
        ctx.globalAlpha = 0.08;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 0.5;
        for (let i = 0; i < 6; i++) {
            const cx = -5 + i * 5;
            const cy = -12 - i * 1.5;
            // Crosshatch pattern for carbon fiber weave
            ctx.beginPath();
            ctx.moveTo(cx, cy); ctx.lineTo(cx + 3, cy + 3); ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx + 3, cy); ctx.lineTo(cx, cy + 3); ctx.stroke();
        }
        ctx.restore();

        // Metallic paint flake sparkle (subtle)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        for (let i = 0; i < 5; i++) {
            const sx = -12 + (i * 7.13) % 35;
            const sy = -20 + (i * 4.77) % 15;
            ctx.fillRect(sx, sy, 0.8, 0.8);
        }

        // Panel rivets along lower edge
        ctx.fillStyle = '#555555';
        for (let i = 0; i < 4; i++) {
            const rx = -8 + i * 8;
            ctx.beginPath();
            ctx.arc(rx, -3, 0.8, 0, Math.PI * 2);
            ctx.fill();
        }

        // Mirror (small stalk from upper fairing)
        ctx.strokeStyle = '#222222';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(frontX - 8, -30);
        ctx.lineTo(frontX - 14, -34);
        ctx.stroke();
        ctx.fillStyle = '#444444';
        ctx.beginPath();
        ctx.ellipse(frontX - 15, -34, 3, 2, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(150, 200, 255, 0.4)';
        ctx.beginPath();
        ctx.ellipse(frontX - 15, -34, 2, 1.5, -0.3, 0, Math.PI * 2);
        ctx.fill();

        // Turn signal indicators (amber, near headlight)
        ctx.fillStyle = '#FF9900';
        ctx.beginPath();
        ctx.ellipse(frontX + 3, -20, 2, 1.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 200, 50, 0.3)';
        ctx.beginPath();
        ctx.ellipse(frontX + 3, -20, 3, 2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Brake light glow at tail (visible when braking)
        if (this.braking) {
            ctx.save();
            ctx.globalAlpha = 0.5;
            const brakeGlow = ctx.createRadialGradient(-23, -14, 0, -23, -14, 12);
            brakeGlow.addColorStop(0, 'rgba(255, 0, 0, 0.7)');
            brakeGlow.addColorStop(1, 'rgba(255, 0, 0, 0)');
            ctx.fillStyle = brakeGlow;
            ctx.beginPath();
            ctx.arc(-23, -14, 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    drawExhaust(ctx) {
        const rearX = -WHEELBASE / 2;

        // Exhaust pipe from engine — heat blueing gradient
        const exhaustGrad = ctx.createLinearGradient(-8, 16, rearX + 5, 12);
        exhaustGrad.addColorStop(0, '#AA9966');     // gold near engine (hottest)
        exhaustGrad.addColorStop(0.3, '#8888AA');   // blue-grey (heat tint)
        exhaustGrad.addColorStop(0.6, '#7777BB');   // purple-blue (heat blueing)
        exhaustGrad.addColorStop(1, '#888888');      // silver at muffler
        ctx.strokeStyle = exhaustGrad;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-8, 16);
        ctx.quadraticCurveTo(-15, 18, rearX + 5, 12);
        ctx.stroke();

        // Pipe clamp rings
        ctx.strokeStyle = '#777777';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-12, 16.5); ctx.lineTo(-11, 17.5); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(rearX + 12, 13); ctx.lineTo(rearX + 13, 14); ctx.stroke();

        // Muffler body with metallic texture
        ctx.fillStyle = '#666666';
        ctx.beginPath();
        ctx.ellipse(rearX + 3, 11, 6, 4, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#555555';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Muffler highlight (chrome reflection)
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.ellipse(rearX + 2, 9, 4, 1.5, 0.1, 0, Math.PI);
        ctx.stroke();

        // Muffler end cap
        ctx.fillStyle = '#444444';
        ctx.beginPath();
        ctx.ellipse(rearX, 11, 4, 3, 0.1, 0, Math.PI * 2);
        ctx.fill();

        // Carbon soot buildup at exhaust tip
        ctx.fillStyle = 'rgba(20, 20, 20, 0.3)';
        ctx.beginPath();
        ctx.ellipse(rearX - 1, 11, 3, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Exhaust tip inner bore
        ctx.fillStyle = '#222222';
        ctx.beginPath();
        ctx.ellipse(rearX, 11, 2.5, 2, 0.1, 0, Math.PI * 2);
        ctx.fill();
    }

    drawFork(ctx) {
        const frontX = WHEELBASE / 2;
        const axleY = WHEEL_RADIUS;
        const forkColor = this.styleOpts.forkColor || '#CCAA00';

        // Front suspension — direct telescoping (positive = compressed, negative = extended)
        const suspVal = this.suspFront || 0;
        const compPixels = suspVal * 1.2;         // amplified for visibility

        // Fork geometry — inverted fork (outer on top, inner on bottom)
        const outerTopY = -20;                    // top of outer tube (triple clamp)
        const outerBottomY = axleY - 4;           // bottom of outer tube
        const innerTopY = outerBottomY - 5 + compPixels;  // slides up when compressed, down when extended
        const innerBottomY = axleY;
        const leftX = frontX - 3;
        const rightX = frontX + 3;

        // --- Outer tubes (upper, colored - these are the stanchions on inverted forks) ---
        ctx.strokeStyle = forkColor;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';

        // Left outer tube
        ctx.beginPath();
        ctx.moveTo(leftX, outerTopY);
        ctx.lineTo(leftX, outerBottomY);
        ctx.stroke();

        // Right outer tube
        ctx.beginPath();
        ctx.moveTo(rightX, outerTopY);
        ctx.lineTo(rightX, outerBottomY);
        ctx.stroke();

        // --- Inner tubes (lower, chrome/silver - these telescope in/out) ---
        ctx.strokeStyle = '#C0C0C0';
        ctx.lineWidth = 3.5;

        // Left inner tube
        ctx.beginPath();
        ctx.moveTo(leftX, innerTopY);
        ctx.lineTo(leftX, innerBottomY);
        ctx.stroke();

        // Right inner tube
        ctx.beginPath();
        ctx.moveTo(rightX, innerTopY);
        ctx.lineTo(rightX, innerBottomY);
        ctx.stroke();

        // Chrome highlight on inner tubes
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(leftX + 1, innerTopY + 1);
        ctx.lineTo(leftX + 1, innerBottomY - 1);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(rightX + 1, innerTopY + 1);
        ctx.lineTo(rightX + 1, innerBottomY - 1);
        ctx.stroke();

        // --- Dust seals (dark rings where inner tube enters outer tube) ---
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(leftX - 3, outerBottomY - 2, 6, 3);
        ctx.fillRect(rightX - 3, outerBottomY - 2, 6, 3);

        // --- Fork spring band (visible between tubes, shows compression state) ---
        const springY = (outerTopY + outerBottomY) / 2;
        const absSusp = Math.abs(suspVal);
        const springHeight = 8 - Math.abs(compPixels) * 0.3;  // spring compresses visually
        const springColor = absSusp > 6 ? '#FF6600' : absSusp > 3 ? '#FFAA00' : forkColor;

        ctx.strokeStyle = springColor;
        ctx.lineWidth = 1.5;
        // Draw small coil representation between the outer tubes
        const coils = 4;
        const coilSpacing = Math.max(1, springHeight / coils);
        for (let i = 0; i < coils; i++) {
            const y = springY - springHeight / 2 + i * coilSpacing;
            ctx.beginPath();
            ctx.moveTo(leftX - 1, y);
            ctx.lineTo(rightX + 1, y + coilSpacing * 0.5);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(rightX + 1, y + coilSpacing * 0.5);
            ctx.lineTo(leftX - 1, y + coilSpacing);
            ctx.stroke();
        }

        // --- Fork cap bolts (top of outer tubes) ---
        ctx.fillStyle = forkColor;
        ctx.beginPath();
        ctx.arc(leftX, outerTopY, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(rightX, outerTopY, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Cap bolt detail (hex socket)
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.beginPath();
        ctx.arc(leftX, outerTopY, 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(rightX, outerTopY, 1, 0, Math.PI * 2);
        ctx.fill();
    }

    drawHandlebars(ctx) {
        const frontX = WHEELBASE / 2;

        ctx.save();
        ctx.translate(frontX, -30);
        ctx.rotate(this.barspinAngle);

        // Clip-on handlebars (low, sporty)
        ctx.strokeStyle = '#222222';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-12, -5);
        ctx.lineTo(0, 0);
        ctx.lineTo(8, -3);
        ctx.stroke();

        // Grips
        ctx.fillStyle = '#333333';
        ctx.beginPath();
        ctx.arc(-12, -5, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(8, -3, 2.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    drawSeat(ctx) {
        const secondaryColor = this.styleOpts.secondaryColor || null;

        // Sport seat (low, flat)
        ctx.fillStyle = '#222222';
        ctx.beginPath();
        ctx.moveTo(-20, -10);
        ctx.quadraticCurveTo(-8, -16, 0, -15);
        ctx.quadraticCurveTo(3, -14, 0, -10);
        ctx.lineTo(-18, -8);
        ctx.closePath();
        ctx.fill();

        // Seat leather grain texture
        ctx.fillStyle = 'rgba(50, 50, 50, 0.3)';
        for (let i = 0; i < 10; i++) {
            const gx = -17 + (i * 2.3) % 16;
            const gy = -13 + (i * 1.7) % 5;
            ctx.fillRect(gx, gy, 0.6, 0.6);
        }

        // Seat stitching lines (diamond pattern)
        ctx.strokeStyle = '#333333';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(-15, -11);
        ctx.quadraticCurveTo(-6, -14, -1, -13);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-12, -10);
        ctx.quadraticCurveTo(-5, -12, 0, -11);
        ctx.stroke();

        // Stitch dots along seam
        ctx.fillStyle = '#444444';
        for (let i = 0; i < 5; i++) {
            const dx = -14 + i * 3;
            const dy = -11 - i * 0.6;
            ctx.fillRect(dx, dy, 0.5, 1);
        }

        // Rear cowl / tail section
        ctx.fillStyle = secondaryColor || this.config.frameColor;
        ctx.beginPath();
        ctx.moveTo(-20, -10);
        ctx.quadraticCurveTo(-25, -14, -22, -18);
        ctx.lineTo(-15, -14);
        ctx.lineTo(-18, -8);
        ctx.closePath();
        ctx.fill();

        // Tail cowl highlight
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-20, -11);
        ctx.quadraticCurveTo(-23, -14, -21, -17);
        ctx.stroke();

        // Tail light
        ctx.fillStyle = '#FF2222';
        ctx.beginPath();
        ctx.ellipse(-23, -14, 3, 2, 0.3, 0, Math.PI * 2);
        ctx.fill();
        // Tail light glow
        ctx.fillStyle = 'rgba(255, 34, 34, 0.3)';
        ctx.beginPath();
        ctx.ellipse(-23, -14, 5, 3, 0.3, 0, Math.PI * 2);
        ctx.fill();
        // Tail light lens detail
        ctx.strokeStyle = '#CC1111';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(-24, -14);
        ctx.lineTo(-22, -14);
        ctx.stroke();
    }

    drawTankCap(ctx) {
        // Fuel tank cap on top of tank area
        ctx.fillStyle = '#888888';
        ctx.beginPath();
        ctx.arc(2, -22, 3, 0, Math.PI * 2);
        ctx.fill();
        // Chrome ring
        ctx.strokeStyle = '#AAAAAA';
        ctx.lineWidth = 1;
        ctx.stroke();
        // Hex socket detail
        ctx.fillStyle = '#666666';
        ctx.beginPath();
        ctx.arc(2, -22, 1.5, 0, Math.PI * 2);
        ctx.fill();
        // Keyhole
        ctx.fillStyle = '#333333';
        ctx.fillRect(1.5, -22.8, 1, 1.6);
        // Chrome highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.beginPath();
        ctx.arc(1, -23, 1, 0, Math.PI * 2);
        ctx.fill();
    }

    drawRider(ctx) {
        const frontX = WHEELBASE / 2;
        const seatX = -10;
        const seatY = -15;

        // Character build support — distinct body shapes
        const build = this.styleOpts.build || 'average';
        const skinColor = this.styleOpts.skinColor || '#D2956E';
        const builds = {
            slim:     { torso: 7,  leg: 5, arm: 3.5, shoulderW: 0,  hipW: 0,   headScale: 0.9 },
            average:  { torso: 9,  leg: 6, arm: 4,   shoulderW: 0,  hipW: 0,   headScale: 1.0 },
            muscular: { torso: 12, leg: 7, arm: 5.5, shoulderW: 4,  hipW: 0,   headScale: 1.05 },
            heavy:    { torso: 14, leg: 8, arm: 5,   shoulderW: 2,  hipW: 3,   headScale: 1.1 },
        };
        const bd = builds[build] || builds.average;

        // Rider in aggressive sport tuck position
        const hipX = seatX;
        const hipY = seatY - 5;
        const shoulderX = hipX + 18;
        const shoulderY = hipY - 12;

        const suitCol = this.suitColor;
        const gloveCol = this.gloveColor;

        // Base position variables
        const footX = 2;
        const footY = 8;
        const kneeX = hipX + 12;
        const kneeY = hipY + 10;
        const handX = frontX;
        const handY = -33;
        const headX = shoulderX + 5;
        const headY = shoulderY - 10;

        // Trick pose overrides
        let trickFootX = footX, trickFootY = footY;
        let trickKneeX = kneeX, trickKneeY = kneeY;
        let trickHandX = handX, trickHandY = handY;
        let trickHeadX = headX, trickHeadY = headY;
        let trickShoulderX = shoulderX, trickShoulderY = shoulderY;

        if (this.activeTrick) {
            switch (this.activeTrick) {
                case 'TAILWHIP':
                    // Legs straight, body upright
                    trickFootX = footX - 15;
                    trickFootY = footY - 5;
                    trickKneeX = kneeX - 8;
                    break;
                case 'SUPERMAN':
                    trickFootX = hipX - 25;
                    trickFootY = hipY + 5;
                    trickKneeX = hipX - 15;
                    trickKneeY = hipY + 3;
                    break;
                case 'NAC-NAC':
                    trickFootX = footX;
                    trickFootY = footY - 15;
                    trickKneeX = kneeX + 5;
                    trickKneeY = kneeY - 10;
                    break;
                case 'CAN-CAN':
                    trickFootX = footX + 10;
                    trickFootY = footY - 12;
                    trickKneeX = kneeX + 8;
                    trickKneeY = kneeY - 8;
                    break;
                case 'KISS OF DEATH':
                    trickHeadX = handX - 3;
                    trickHeadY = handY + 2;
                    trickShoulderX = shoulderX + 5;
                    trickShoulderY = shoulderY + 3;
                    break;
                case 'HEEL CLICKER':
                    trickFootX = hipX - 10;
                    trickFootY = hipY - 15;
                    trickKneeX = hipX - 5;
                    trickKneeY = hipY - 8;
                    break;
                case 'LAZY BOY':
                    trickHandX = hipX - 10;
                    trickHandY = hipY - 5;
                    trickFootX = handX;
                    trickFootY = handY + 5;
                    trickKneeX = shoulderX;
                    trickKneeY = shoulderY + 5;
                    break;
                case 'INDIAN AIR':
                    trickFootX = hipX + 5;
                    trickFootY = hipY - 2;
                    trickKneeX = hipX + 3;
                    trickKneeY = hipY + 5;
                    break;
                case 'NO HANDER':
                    // Hands off bars, arms spread wide
                    trickHandX = shoulderX - 15;
                    trickHandY = shoulderY - 12;
                    trickShoulderX = shoulderX;
                    trickShoulderY = shoulderY - 2;
                    break;
            }
        }

        // Legs (tucked in tight against the bike)
        ctx.strokeStyle = suitCol;
        ctx.lineWidth = bd.leg;
        ctx.lineCap = 'round';

        // Right leg (visible)
        ctx.beginPath();
        ctx.moveTo(hipX, hipY);
        ctx.quadraticCurveTo(trickKneeX, trickKneeY, trickFootX, trickFootY);
        ctx.stroke();

        // Boot (scaled with build)
        ctx.fillStyle = '#111111';
        ctx.beginPath();
        ctx.ellipse(trickFootX, trickFootY, 4 + bd.leg * 0.3, 2.5 + bd.leg * 0.15, 0.3, 0, Math.PI * 2);
        ctx.fill();

        // Heavy build hip bulk
        if (bd.hipW > 0) {
            ctx.fillStyle = suitCol;
            ctx.beginPath();
            ctx.ellipse(hipX + 4, hipY + 2, bd.hipW + 4, bd.hipW + 2, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        // Torso (leaning forward aggressively)
        ctx.strokeStyle = suitCol;
        ctx.lineWidth = bd.torso;
        ctx.beginPath();
        ctx.moveTo(hipX, hipY);
        ctx.lineTo(trickShoulderX, trickShoulderY);
        ctx.stroke();

        // Muscular/heavy shoulder bulk
        if (bd.shoulderW > 0) {
            ctx.fillStyle = suitCol;
            ctx.beginPath();
            ctx.ellipse(trickShoulderX, trickShoulderY, bd.shoulderW + 3, bd.shoulderW + 1, -0.3, 0, Math.PI * 2);
            ctx.fill();
        }

        // Leather suit accent stripe
        ctx.strokeStyle = this.config.frameColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(hipX + 2, hipY - 2);
        ctx.lineTo(trickShoulderX - 2, trickShoulderY + 2);
        ctx.stroke();

        // Leather suit texture — subtle perforated areas
        ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
        const midTorsoX = (hipX + trickShoulderX) / 2;
        const midTorsoY = (hipY + trickShoulderY) / 2;
        for (let i = 0; i < 6; i++) {
            const px = midTorsoX - 3 + (i * 1.9) % 8;
            const py = midTorsoY - 3 + (i * 2.3) % 6;
            ctx.fillRect(px, py, 0.5, 0.5);
        }

        // Shoulder armor padding outline
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.ellipse(trickShoulderX - 1, trickShoulderY, 5, 3, -0.4, 0, Math.PI * 2);
        ctx.stroke();

        // Arms (reaching to clip-ons)
        ctx.strokeStyle = suitCol;
        ctx.lineWidth = bd.arm;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(trickShoulderX, trickShoulderY);
        ctx.quadraticCurveTo(trickShoulderX + 8, trickShoulderY + 3, trickHandX - 5, trickHandY);
        ctx.stroke();

        // Muscular bicep bulge
        if (build === 'muscular') {
            const bicepX = trickShoulderX + (trickShoulderX + 8 - trickShoulderX) * 0.4;
            const bicepY = trickShoulderY + (trickShoulderY + 3 - trickShoulderY) * 0.4;
            ctx.fillStyle = suitCol;
            ctx.beginPath();
            ctx.ellipse(bicepX + 2, bicepY - 1, 4, 2.5, -0.5, 0, Math.PI * 2);
            ctx.fill();
        }

        // Gloves (skin-toned base under glove color, scaled with build)
        ctx.fillStyle = gloveCol || skinColor;
        ctx.beginPath();
        ctx.arc(trickHandX - 5, trickHandY, 2 + bd.arm * 0.3, 0, Math.PI * 2);
        ctx.fill();

        // Head / Helmet (scaled with build)
        ctx.save();
        ctx.translate(trickHeadX, trickHeadY);
        ctx.scale(bd.headScale, bd.headScale);
        ctx.translate(-trickHeadX, -trickHeadY);
        this.drawHelmet(ctx, trickHeadX, trickHeadY, trickShoulderX, trickShoulderY);
        ctx.restore();

        // Aerodynamic back hump (scaled with build)
        if (this.helmetStyle !== 'none') {
            ctx.fillStyle = this.config.helmetColor;
            ctx.beginPath();
            ctx.ellipse(trickShoulderX - 5, trickShoulderY - 3, 5 + bd.torso * 0.3, 3 + bd.torso * 0.2, -0.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
            ctx.beginPath();
            ctx.ellipse(trickShoulderX - 5, trickShoulderY - 1, 4 + bd.torso * 0.3, 2 + bd.torso * 0.15, -0.4, 0, Math.PI);
            ctx.fill();
        }

        // Knee puck with wear marks (scaled with build)
        ctx.fillStyle = '#FFFF00';
        ctx.beginPath();
        ctx.arc(trickKneeX, trickKneeY, 1.5 + bd.leg * 0.2, 0, Math.PI * 2);
        ctx.fill();
        // Puck wear scratches
        ctx.strokeStyle = 'rgba(200, 180, 0, 0.6)';
        ctx.lineWidth = 0.3;
        ctx.beginPath();
        ctx.moveTo(trickKneeX - 1, trickKneeY - 0.5);
        ctx.lineTo(trickKneeX + 1, trickKneeY + 0.5);
        ctx.stroke();

        // Boot sole tread detail
        ctx.strokeStyle = 'rgba(50, 50, 50, 0.3)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(trickFootX - 2, trickFootY + 1);
        ctx.lineTo(trickFootX + 3, trickFootY + 1);
        ctx.stroke();
    }

    drawHelmet(ctx, headX, headY, shoulderX, shoulderY) {
        const hc = this.config.helmetColor;

        switch (this.helmetStyle) {
            case 'sport':
            default:
                // Full-face sport helmet (original)
                ctx.fillStyle = hc;
                ctx.beginPath();
                ctx.arc(headX, headY, 10, 0, Math.PI * 2);
                ctx.fill();
                // Visor
                ctx.fillStyle = COLORS.riderVisor;
                ctx.beginPath();
                ctx.ellipse(headX + 3, headY, 8, 6, 0, -0.8, 0.8);
                ctx.fill();
                // Visor glare
                ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
                ctx.beginPath();
                ctx.ellipse(headX + 5, headY - 2, 3, 2, 0.3, 0, Math.PI * 2);
                ctx.fill();
                // Chin guard
                ctx.fillStyle = hc;
                ctx.beginPath();
                ctx.arc(headX + 4, headY + 5, 5, 0, Math.PI);
                ctx.fill();
                break;

            case 'motocross':
                // Motocross helmet — taller, extended chin, visor peak
                ctx.fillStyle = hc;
                ctx.beginPath();
                ctx.arc(headX, headY, 11, 0, Math.PI * 2);
                ctx.fill();
                // Peak / visor brim sticking up
                ctx.fillStyle = hc;
                ctx.beginPath();
                ctx.moveTo(headX + 5, headY - 10);
                ctx.lineTo(headX + 18, headY - 14);
                ctx.lineTo(headX + 15, headY - 8);
                ctx.lineTo(headX + 5, headY - 6);
                ctx.closePath();
                ctx.fill();
                // Peak shadow
                ctx.fillStyle = 'rgba(0,0,0,0.2)';
                ctx.beginPath();
                ctx.moveTo(headX + 5, headY - 8);
                ctx.lineTo(headX + 15, headY - 10);
                ctx.lineTo(headX + 13, headY - 7);
                ctx.lineTo(headX + 5, headY - 6);
                ctx.closePath();
                ctx.fill();
                // Goggle area (large, rectangular)
                ctx.fillStyle = '#333333';
                ctx.beginPath();
                ctx.roundRect(headX - 1, headY - 5, 14, 7, 3);
                ctx.fill();
                // Goggle lens
                ctx.fillStyle = '#FF8800';
                ctx.beginPath();
                ctx.roundRect(headX + 1, headY - 4, 10, 5, 2);
                ctx.fill();
                // Goggle glare
                ctx.fillStyle = 'rgba(255,255,255,0.3)';
                ctx.beginPath();
                ctx.ellipse(headX + 7, headY - 3, 3, 1.5, 0.2, 0, Math.PI * 2);
                ctx.fill();
                // Extended chin guard (moto style)
                ctx.fillStyle = hc;
                ctx.beginPath();
                ctx.moveTo(headX + 2, headY + 4);
                ctx.lineTo(headX + 12, headY + 2);
                ctx.lineTo(headX + 10, headY + 9);
                ctx.lineTo(headX, headY + 10);
                ctx.closePath();
                ctx.fill();
                // Chin vent
                ctx.fillStyle = '#333';
                ctx.fillRect(headX + 3, headY + 5, 5, 2);
                break;

            case 'openface':
                // Open face 3/4 helmet — no chin guard, face visible
                ctx.fillStyle = hc;
                ctx.beginPath();
                ctx.arc(headX, headY - 1, 10, Math.PI, Math.PI * 2 + 0.5);
                ctx.fill();
                // Helmet rim
                ctx.strokeStyle = hc;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(headX, headY - 1, 10, 0.5, Math.PI);
                ctx.stroke();
                // Short visor (flip-up style)
                ctx.fillStyle = 'rgba(100,180,255,0.5)';
                ctx.beginPath();
                ctx.moveTo(headX + 6, headY - 6);
                ctx.lineTo(headX + 14, headY - 10);
                ctx.lineTo(headX + 12, headY - 5);
                ctx.lineTo(headX + 7, headY - 3);
                ctx.closePath();
                ctx.fill();
                // Face (visible chin and mouth area)
                ctx.fillStyle = COLORS.riderSkin;
                ctx.beginPath();
                ctx.arc(headX + 3, headY + 4, 5, 0, Math.PI);
                ctx.fill();
                // Sunglasses
                ctx.fillStyle = '#111';
                ctx.beginPath();
                ctx.ellipse(headX + 5, headY, 5, 3, 0, 0, Math.PI * 2);
                ctx.fill();
                break;

            case 'retro':
                // Retro bubble helmet — round, large bubble visor
                ctx.fillStyle = hc;
                ctx.beginPath();
                ctx.arc(headX, headY, 11, 0, Math.PI * 2);
                ctx.fill();
                // Racing stripe (center line)
                ctx.strokeStyle = '#FFFFFF';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(headX, headY, 11, -Math.PI * 0.8, -Math.PI * 0.2);
                ctx.stroke();
                // Bubble visor (large, tinted)
                ctx.fillStyle = 'rgba(150, 220, 255, 0.4)';
                ctx.strokeStyle = 'rgba(200, 240, 255, 0.5)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.ellipse(headX + 4, headY, 9, 8, 0, -1.0, 1.0);
                ctx.fill();
                ctx.stroke();
                // Bubble glare
                ctx.fillStyle = 'rgba(255,255,255,0.25)';
                ctx.beginPath();
                ctx.ellipse(headX + 7, headY - 3, 4, 3, 0.3, 0, Math.PI * 2);
                ctx.fill();
                // Chin strap
                ctx.strokeStyle = '#555';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(headX - 5, headY + 8);
                ctx.quadraticCurveTo(headX, headY + 12, headX + 5, headY + 8);
                ctx.stroke();
                break;

            case 'racing':
                // Racing helmet — aerodynamic with rear spoiler
                ctx.fillStyle = hc;
                ctx.beginPath();
                ctx.arc(headX, headY, 10, 0, Math.PI * 2);
                ctx.fill();
                // Visor (narrow, aggressive slit)
                ctx.fillStyle = COLORS.riderVisor;
                ctx.beginPath();
                ctx.moveTo(headX + 2, headY - 3);
                ctx.lineTo(headX + 12, headY - 2);
                ctx.lineTo(headX + 12, headY + 2);
                ctx.lineTo(headX + 2, headY + 3);
                ctx.closePath();
                ctx.fill();
                // Visor glare
                ctx.fillStyle = 'rgba(255,255,255,0.15)';
                ctx.beginPath();
                ctx.ellipse(headX + 8, headY - 1, 3, 1.5, 0, 0, Math.PI * 2);
                ctx.fill();
                // Chin guard (aggressive)
                ctx.fillStyle = hc;
                ctx.beginPath();
                ctx.moveTo(headX + 3, headY + 3);
                ctx.lineTo(headX + 10, headY + 2);
                ctx.lineTo(headX + 8, headY + 8);
                ctx.lineTo(headX + 1, headY + 9);
                ctx.closePath();
                ctx.fill();
                // Chin vent
                ctx.fillStyle = '#222';
                ctx.fillRect(headX + 3, headY + 5, 4, 2);
                // Rear spoiler
                ctx.fillStyle = hc;
                ctx.beginPath();
                ctx.moveTo(headX - 8, headY - 6);
                ctx.lineTo(headX - 16, headY - 10);
                ctx.lineTo(headX - 14, headY - 6);
                ctx.lineTo(headX - 8, headY - 4);
                ctx.closePath();
                ctx.fill();
                // Spoiler edge highlight
                ctx.strokeStyle = 'rgba(255,255,255,0.2)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(headX - 8, headY - 6);
                ctx.lineTo(headX - 16, headY - 10);
                ctx.stroke();
                // Air vents on top
                ctx.fillStyle = '#333';
                for (let i = 0; i < 3; i++) {
                    ctx.fillRect(headX - 4 + i * 3, headY - 10, 2, 3);
                }
                break;

            case 'fullface':
                // Full-face helmet with solid chin bar and narrow visor slit
                ctx.fillStyle = hc;
                ctx.beginPath();
                ctx.arc(headX, headY, 11, 0, Math.PI * 2);
                ctx.fill();
                // Solid chin bar
                ctx.fillStyle = hc;
                ctx.beginPath();
                ctx.moveTo(headX + 2, headY + 3);
                ctx.lineTo(headX + 12, headY + 1);
                ctx.lineTo(headX + 11, headY + 10);
                ctx.lineTo(headX - 1, headY + 11);
                ctx.closePath();
                ctx.fill();
                // Narrow visor slit
                ctx.fillStyle = COLORS.riderVisor;
                ctx.fillRect(headX + 1, headY - 2, 12, 4);
                // Visor glare
                ctx.fillStyle = 'rgba(255,255,255,0.2)';
                ctx.fillRect(headX + 6, headY - 1, 4, 2);
                // Top vents
                ctx.fillStyle = '#333';
                ctx.fillRect(headX - 3, headY - 11, 2, 3);
                ctx.fillRect(headX + 1, headY - 11, 2, 3);
                break;

            case 'modular':
                // Modular flip-up helmet — wider visor, visible chin mechanism
                ctx.fillStyle = hc;
                ctx.beginPath();
                ctx.arc(headX, headY, 11, 0, Math.PI * 2);
                ctx.fill();
                // Flip-up chin section (slightly separated)
                ctx.fillStyle = hc;
                ctx.beginPath();
                ctx.moveTo(headX + 3, headY + 2);
                ctx.lineTo(headX + 13, headY);
                ctx.lineTo(headX + 12, headY + 9);
                ctx.lineTo(headX + 1, headY + 10);
                ctx.closePath();
                ctx.fill();
                // Hinge line (visible mechanism)
                ctx.strokeStyle = '#888';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(headX + 2, headY + 2);
                ctx.lineTo(headX + 12, headY);
                ctx.stroke();
                // Wide visor
                ctx.fillStyle = 'rgba(100,180,255,0.5)';
                ctx.beginPath();
                ctx.ellipse(headX + 5, headY - 1, 8, 5, 0, -0.7, 0.7);
                ctx.fill();
                // Visor glare
                ctx.fillStyle = 'rgba(255,255,255,0.25)';
                ctx.beginPath();
                ctx.ellipse(headX + 7, headY - 3, 3, 2, 0.2, 0, Math.PI * 2);
                ctx.fill();
                break;

            case 'dual':
                // Dual-sport helmet — peak visor + chin guard
                ctx.fillStyle = hc;
                ctx.beginPath();
                ctx.arc(headX, headY, 10, 0, Math.PI * 2);
                ctx.fill();
                // Peak visor (like motocross but shorter)
                ctx.fillStyle = hc;
                ctx.beginPath();
                ctx.moveTo(headX + 4, headY - 9);
                ctx.lineTo(headX + 14, headY - 12);
                ctx.lineTo(headX + 12, headY - 7);
                ctx.lineTo(headX + 4, headY - 6);
                ctx.closePath();
                ctx.fill();
                // Chin guard
                ctx.fillStyle = hc;
                ctx.beginPath();
                ctx.moveTo(headX + 2, headY + 3);
                ctx.lineTo(headX + 11, headY + 1);
                ctx.lineTo(headX + 9, headY + 8);
                ctx.lineTo(headX, headY + 9);
                ctx.closePath();
                ctx.fill();
                // Visor (medium)
                ctx.fillStyle = COLORS.riderVisor;
                ctx.beginPath();
                ctx.ellipse(headX + 4, headY - 1, 7, 5, 0, -0.6, 0.6);
                ctx.fill();
                // Visor glare
                ctx.fillStyle = 'rgba(255,255,255,0.2)';
                ctx.beginPath();
                ctx.ellipse(headX + 6, headY - 3, 3, 1.5, 0.3, 0, Math.PI * 2);
                ctx.fill();
                break;

            case 'novelty':
                // Novelty half helmet — minimal coverage, exposed face
                ctx.fillStyle = hc;
                ctx.beginPath();
                ctx.arc(headX, headY - 2, 10, Math.PI * 1.1, Math.PI * 2.1);
                ctx.fill();
                // Helmet rim edge
                ctx.strokeStyle = '#888';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.arc(headX, headY - 2, 10, 0.1, Math.PI * 1.1);
                ctx.stroke();
                // Exposed face
                ctx.fillStyle = COLORS.riderSkin;
                ctx.beginPath();
                ctx.arc(headX + 2, headY + 2, 6, 0, Math.PI);
                ctx.fill();
                // Sunglasses (aviator style)
                ctx.fillStyle = '#111';
                ctx.beginPath();
                ctx.ellipse(headX + 4, headY - 1, 5, 3.5, 0, 0, Math.PI * 2);
                ctx.fill();
                // Sunglasses glare
                ctx.fillStyle = 'rgba(255,255,255,0.15)';
                ctx.beginPath();
                ctx.ellipse(headX + 5, headY - 2, 2, 1.5, 0.3, 0, Math.PI * 2);
                ctx.fill();
                // Chin strap
                ctx.strokeStyle = '#555';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(headX - 4, headY + 6);
                ctx.quadraticCurveTo(headX + 2, headY + 10, headX + 6, headY + 5);
                ctx.stroke();
                break;

            case 'trooper':
                ctx.fillStyle = '#EEEEEE';
                ctx.beginPath();
                ctx.ellipse(headX, headY - 2, 10, 11, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#111111';
                ctx.fillRect(headX - 8, headY - 4, 16, 3);
                ctx.fillStyle = '#333333';
                ctx.fillRect(headX - 7, headY + 2, 14, 4);
                break;
            case 'viking':
                ctx.fillStyle = '#8B7355';
                ctx.beginPath();
                ctx.ellipse(headX, headY - 1, 9, 10, 0, Math.PI, 0);
                ctx.fill();
                ctx.strokeStyle = '#999999'; ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(headX - 10, headY - 2); ctx.quadraticCurveTo(headX - 14, headY - 14, headX - 8, headY - 16);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(headX + 10, headY - 2); ctx.quadraticCurveTo(headX + 14, headY - 14, headX + 8, headY - 16);
                ctx.stroke();
                break;
            case 'samurai':
                ctx.fillStyle = '#1A1A1A';
                ctx.beginPath();
                ctx.ellipse(headX, headY - 2, 10, 11, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#CC0000';
                ctx.fillRect(headX - 11, headY - 1, 22, 3);
                ctx.fillStyle = '#333333';
                ctx.beginPath();
                ctx.moveTo(headX - 8, headY + 4); ctx.lineTo(headX + 8, headY + 4); ctx.lineTo(headX + 6, headY + 10); ctx.lineTo(headX - 6, headY + 10);
                ctx.closePath();
                ctx.fill();
                break;
            case 'roman':
                ctx.fillStyle = '#C0A050';
                ctx.beginPath();
                ctx.ellipse(headX, headY - 1, 9, 10, 0, Math.PI, 0);
                ctx.fill();
                ctx.fillStyle = '#CC0000';
                ctx.fillRect(headX - 2, headY - 14, 4, 12);
                for (let f = -1; f <= 1; f += 2) {
                    ctx.fillRect(headX - 2 + f * 2, headY - 14, 2, 4);
                }
                ctx.fillStyle = '#AA8844';
                ctx.fillRect(headX - 10, headY - 2, 20, 3);
                break;
            case 'astronaut':
                ctx.fillStyle = '#EEEEEE';
                ctx.beginPath();
                ctx.arc(headX, headY - 1, 12, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = 'rgba(255, 200, 50, 0.4)';
                ctx.beginPath();
                ctx.arc(headX, headY, 8, -0.5, 0.5);
                ctx.fill();
                ctx.strokeStyle = '#CCCCCC';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.arc(headX, headY - 1, 12, 0, Math.PI * 2);
                ctx.stroke();
                break;
            case 'knight':
                ctx.fillStyle = '#888888';
                ctx.fillRect(headX - 8, headY - 12, 16, 18);
                ctx.fillStyle = '#666666';
                ctx.fillRect(headX - 9, headY - 3, 18, 3);
                ctx.fillStyle = '#111111';
                ctx.fillRect(headX - 5, headY - 5, 10, 2);
                break;
            case 'pilot':
                ctx.fillStyle = '#8B6914';
                ctx.beginPath();
                ctx.ellipse(headX, headY - 2, 9, 9, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#555555';
                ctx.beginPath();
                ctx.ellipse(headX, headY - 6, 7, 4, 0, 0, Math.PI);
                ctx.fill();
                ctx.strokeStyle = '#444444';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.ellipse(headX, headY - 6, 7, 4, 0, 0, Math.PI);
                ctx.stroke();
                break;
            case 'firefighter':
                ctx.fillStyle = '#FFD700';
                ctx.fillRect(headX - 10, headY - 8, 20, 5);
                ctx.fillRect(headX - 8, headY - 3, 16, 8);
                ctx.fillStyle = 'rgba(200,200,200,0.3)';
                ctx.fillRect(headX - 7, headY, 14, 8);
                break;
            case 'construction':
                ctx.fillStyle = '#FF8C00';
                ctx.beginPath();
                ctx.moveTo(headX - 10, headY - 2);
                ctx.lineTo(headX + 10, headY - 2);
                ctx.lineTo(headX + 8, headY - 8);
                ctx.lineTo(headX - 8, headY - 8);
                ctx.closePath();
                ctx.fill();
                ctx.fillRect(headX - 11, headY - 3, 22, 3);
                break;
            case 'crown':
                ctx.fillStyle = '#FFD700';
                ctx.beginPath();
                ctx.moveTo(headX - 8, headY - 4);
                ctx.lineTo(headX - 8, headY - 12); ctx.lineTo(headX - 4, headY - 8);
                ctx.lineTo(headX, headY - 14); ctx.lineTo(headX + 4, headY - 8);
                ctx.lineTo(headX + 8, headY - 12); ctx.lineTo(headX + 8, headY - 4);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#FF0000';
                ctx.beginPath(); ctx.arc(headX - 4, headY - 6, 1.5, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#0000FF';
                ctx.beginPath(); ctx.arc(headX + 4, headY - 6, 1.5, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#00CC00';
                ctx.beginPath(); ctx.arc(headX, headY - 8, 1.5, 0, Math.PI * 2); ctx.fill();
                break;
            case 'tophat':
                ctx.fillStyle = '#111111';
                ctx.fillRect(headX - 5, headY - 20, 10, 16);
                ctx.fillRect(headX - 9, headY - 5, 18, 3);
                break;
            case 'beanie':
                ctx.fillStyle = hc;
                ctx.beginPath();
                ctx.ellipse(headX, headY - 3, 9, 8, 0, Math.PI, 0);
                ctx.fill();
                ctx.fillStyle = hc;
                ctx.fillRect(headX - 9, headY - 4, 18, 4);
                ctx.beginPath();
                ctx.arc(headX, headY - 11, 3, 0, Math.PI * 2);
                ctx.fill();
                break;
            case 'bandana':
                ctx.fillStyle = hc;
                ctx.beginPath();
                ctx.moveTo(headX - 9, headY - 3);
                ctx.lineTo(headX, headY - 10);
                ctx.lineTo(headX + 9, headY - 3);
                ctx.closePath();
                ctx.fill();
                ctx.fillRect(headX - 9, headY - 3, 18, 3);
                ctx.fillStyle = '#111111';
                ctx.fillRect(headX + 6, headY - 1, 5, 2);
                break;
            case 'baseball':
                ctx.fillStyle = hc;
                ctx.beginPath();
                ctx.ellipse(headX, headY - 3, 9, 7, 0, Math.PI, 0);
                ctx.fill();
                ctx.fillStyle = hc;
                ctx.fillRect(headX - 10, headY - 4, 6, 3);
                break;
            case 'mohawk':
                ctx.fillStyle = hc || '#FF0000';
                for (let m = -6; m <= 6; m += 3) {
                    ctx.fillRect(headX + m - 1, headY - 14 + Math.abs(m) * 0.3, 2, 10 - Math.abs(m) * 0.5);
                }
                break;

            case 'none':
                // No helmet — show head with hair
                // Head
                ctx.fillStyle = COLORS.riderSkin;
                ctx.beginPath();
                ctx.arc(headX, headY, 8, 0, Math.PI * 2);
                ctx.fill();
                // Hair (messy on top)
                ctx.fillStyle = '#443322';
                ctx.beginPath();
                ctx.arc(headX - 1, headY - 3, 7, Math.PI, Math.PI * 2);
                ctx.fill();
                // Hair strands blowing back
                ctx.strokeStyle = '#443322';
                ctx.lineWidth = 2;
                ctx.lineCap = 'round';
                for (let i = 0; i < 4; i++) {
                    ctx.beginPath();
                    ctx.moveTo(headX - 3 - i * 2, headY - 5 + i * 1.5);
                    ctx.lineTo(headX - 10 - i * 3, headY - 3 + i * 2);
                    ctx.stroke();
                }
                // Eye (simple dot)
                ctx.fillStyle = '#222';
                ctx.beginPath();
                ctx.arc(headX + 4, headY - 1, 1.5, 0, Math.PI * 2);
                ctx.fill();
                // Mouth
                ctx.strokeStyle = '#AA6644';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.arc(headX + 4, headY + 3, 2, 0, Math.PI);
                ctx.stroke();
                break;
        }
    }

    drawGun(ctx) {
        if (!this.gunId || (this.mapMode !== 'zombie' && this.mapMode !== 'cyborg')) return;
        const gunConfig = GUNS[this.gunId];
        if (!gunConfig) return;

        const gx = 13;  // shoulder area
        const gy = -37;
        const accent = gunConfig.color;

        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(-0.15); // slight forward angle

        switch (this.gunId) {
            case 'pistol':
                ctx.fillStyle = '#444';
                ctx.fillRect(0, -2, 10, 4);
                ctx.fillStyle = accent;
                ctx.fillRect(6, -1, 3, 2);
                break;
            case 'deagle':
                ctx.fillStyle = '#444';
                ctx.fillRect(0, -3, 14, 5);
                ctx.fillStyle = accent;
                ctx.fillRect(10, -2, 3, 3);
                break;
            case 'dualuzis':
                ctx.fillStyle = '#444';
                ctx.fillRect(0, -4, 10, 3);
                ctx.fillRect(0, 1, 10, 3);
                ctx.fillStyle = accent;
                ctx.fillRect(7, -3, 2, 2);
                ctx.fillRect(7, 2, 2, 2);
                break;
            case 'smg':
                ctx.fillStyle = '#444';
                ctx.fillRect(-4, -2, 16, 4);
                ctx.fillRect(-6, -1, 4, 3);
                ctx.fillStyle = accent;
                ctx.fillRect(8, -1, 3, 2);
                break;
            case 'ak47':
                ctx.fillStyle = '#444';
                ctx.fillRect(-2, -2, 22, 4);
                ctx.fillStyle = '#8B6914';
                ctx.fillRect(-2, 2, 10, 3);
                ctx.fillStyle = accent;
                ctx.fillRect(8, 1, 3, 5);
                break;
            case 'm16':
                ctx.fillStyle = '#444';
                ctx.fillRect(-2, -2, 24, 4);
                ctx.fillStyle = accent;
                ctx.fillRect(18, -4, 4, 3);
                ctx.fillRect(10, 1, 3, 5);
                break;
            case 'sniper':
                ctx.fillStyle = '#444';
                ctx.fillRect(-4, -1.5, 30, 3);
                ctx.fillStyle = accent;
                ctx.fillRect(20, -4, 6, 3);
                ctx.fillRect(-6, 0, 4, 3);
                break;
            case 'minigun':
                ctx.fillStyle = '#444';
                for (let i = -2; i <= 2; i++) {
                    ctx.fillRect(0, i * 2.5 - 1, 20, 2);
                }
                ctx.fillStyle = accent;
                ctx.beginPath();
                ctx.arc(-2, 0, 5, 0, Math.PI * 2);
                ctx.fill();
                break;
            case 'shotgun':
                ctx.fillStyle = '#444';
                ctx.fillRect(-2, -2, 18, 3);
                ctx.fillRect(-2, 0, 18, 3);
                ctx.fillStyle = accent;
                ctx.fillRect(-4, -1, 4, 4);
                break;
            case 'rpg':
                ctx.fillStyle = '#444';
                ctx.fillRect(-4, -3, 26, 6);
                ctx.fillStyle = '#FF4400';
                ctx.beginPath();
                ctx.moveTo(22, 0);
                ctx.lineTo(26, -3);
                ctx.lineTo(26, 3);
                ctx.closePath();
                ctx.fill();
                break;
            case 'flamethrower':
                ctx.fillStyle = '#444';
                ctx.fillRect(-2, -2, 20, 4);
                ctx.fillStyle = accent;
                ctx.fillRect(16, -3, 4, 6);
                ctx.fillRect(-4, 1, 6, 4);
                break;
            case 'crossbow':
                ctx.fillStyle = accent;
                ctx.fillRect(0, -1, 18, 2);
                ctx.fillRect(8, -6, 2, 12);
                ctx.strokeStyle = '#888';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(8, -6);
                ctx.lineTo(2, -1);
                ctx.moveTo(8, 6);
                ctx.lineTo(2, 1);
                ctx.stroke();
                break;
            case 'destroyer':
                // Missile launcher tube
                ctx.fillStyle = '#444';
                ctx.fillRect(-2, -4, 24, 8);
                ctx.fillStyle = '#222';
                ctx.fillRect(18, -5, 4, 10);
                // Warhead visible
                ctx.fillStyle = '#FF0044';
                ctx.beginPath();
                ctx.moveTo(22, 0);
                ctx.lineTo(26, -3);
                ctx.lineTo(26, 3);
                ctx.closePath();
                ctx.fill();
                // Sight
                ctx.fillStyle = '#FF0000';
                ctx.fillRect(10, -6, 2, 3);
                break;
            case 'laser':
                ctx.fillStyle = '#444';
                ctx.fillRect(-2, -2, 22, 4);
                ctx.fillStyle = '#FF00FF';
                ctx.fillRect(16, -3, 5, 6);
                ctx.fillRect(5, -3, 3, 2);
                break;
            case 'grenade':
                ctx.fillStyle = '#444';
                ctx.fillRect(-2, -3, 20, 6);
                ctx.fillStyle = '#556B2F';
                ctx.beginPath();
                ctx.arc(18, 0, 4, 0, Math.PI * 2);
                ctx.fill();
                break;
            case 'plasma':
                ctx.fillStyle = '#444';
                ctx.fillRect(-2, -3, 22, 6);
                ctx.fillStyle = '#00CCFF';
                ctx.beginPath();
                ctx.arc(20, 0, 4, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 0.3;
                ctx.beginPath();
                ctx.arc(20, 0, 6, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 1;
                break;
            case 'railgun':
                ctx.fillStyle = '#444';
                ctx.fillRect(-4, -2, 30, 4);
                ctx.fillStyle = '#4444FF';
                ctx.fillRect(22, -4, 4, 8);
                ctx.fillRect(-6, -1, 4, 2);
                // Coils
                ctx.strokeStyle = '#6666FF';
                ctx.lineWidth = 1;
                for (let i = 0; i < 4; i++) {
                    ctx.beginPath();
                    ctx.arc(4 + i * 5, 0, 3, 0, Math.PI * 2);
                    ctx.stroke();
                }
                break;
            case 'icegun':
                ctx.fillStyle = '#88DDFF';
                ctx.fillRect(0, -2, 14, 4);
                ctx.fillStyle = '#AAEEFF';
                ctx.beginPath(); ctx.arc(14, 0, 3, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#4488AA';
                ctx.fillRect(-2, -3, 4, 6);
                break;
            case 'thunderstaff':
                ctx.fillStyle = '#8B4513';
                ctx.fillRect(-2, -1.5, 20, 3);
                ctx.fillStyle = '#FFFF00';
                ctx.beginPath();
                ctx.moveTo(18, -4); ctx.lineTo(20, 0); ctx.lineTo(18, 4); ctx.lineTo(16, 0);
                ctx.closePath();
                ctx.fill();
                break;
            case 'acidlauncher':
                ctx.fillStyle = '#444444';
                ctx.fillRect(0, -3, 12, 6);
                ctx.fillStyle = '#44FF00';
                ctx.beginPath(); ctx.arc(12, 0, 4, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#333333';
                ctx.fillRect(-3, -2, 5, 4);
                break;
            case 'boomerang':
                ctx.fillStyle = '#CC8844';
                ctx.beginPath();
                ctx.moveTo(0, -4); ctx.quadraticCurveTo(8, -4, 12, 0);
                ctx.quadraticCurveTo(8, 4, 0, 4);
                ctx.closePath();
                ctx.fill();
                break;
            case 'shuriken':
                ctx.fillStyle = '#CCCCCC';
                ctx.save();
                ctx.rotate(performance.now() / 200);
                for (let s = 0; s < 4; s++) {
                    ctx.fillRect(-1, -6, 2, 6);
                    ctx.rotate(Math.PI / 2);
                }
                ctx.restore();
                break;
            case 'gravitygun':
                ctx.fillStyle = '#444444';
                ctx.fillRect(0, -3, 14, 6);
                ctx.fillStyle = '#9944FF';
                ctx.beginPath(); ctx.arc(14, 0, 4, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = 'rgba(153, 68, 255, 0.3)';
                ctx.beginPath(); ctx.arc(14, 0, 6, 0, Math.PI * 2); ctx.fill();
                break;
            default:
                ctx.fillStyle = '#444';
                ctx.fillRect(0, -2, 12, 4);
                break;
        }

        ctx.restore();
    }
}
