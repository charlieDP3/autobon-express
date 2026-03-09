class TrickSystem {
    constructor() {
        this.reset();
    }

    reset() {
        this.totalRotation = 0;
        this.awardedFlips = 0;
        this.wheelieTimer = 0;
        this.wasInAir = false;
        this.comboTricks = [];
        this.comboMultiplier = 1;
        this.comboTimer = 0;
        this.pendingScore = 0;
        this.trickPopups = [];
        this.stoppieTimer = 0;
        this.stoppieActive = false;
        this.trickActive = null; // current active trick object
        this.trickActiveKey = null; // which key activated it
    }

    update(bike, input, dt) {
        // Combo timer
        if (this.comboTimer > 0) {
            this.comboTimer -= dt;
            if (this.comboTimer <= 0) {
                this.endCombo();
            }
        }

        // Update trick popups
        for (let i = this.trickPopups.length - 1; i >= 0; i--) {
            this.trickPopups[i].timer -= dt;
            this.trickPopups[i].y -= 40 * dt;
            if (this.trickPopups[i].timer <= 0) {
                this.trickPopups.splice(i, 1);
            }
        }

        // Wheelie detection — only counts at full wheelie angle (near max tilt)
        if (bike.onGround && bike.angle > WHEELIE_ANGLE_MIN && bike.angle < WHEELIE_ANGLE_MAX && bike.vx > 50) {
            this.wheelieTimer += dt;
        } else {
            if (this.wheelieTimer >= WHEELIE_MIN_TIME) {
                const durationMult = 1 + Math.floor(this.wheelieTimer / 1.0) * 0.5;
                const bonus = Math.floor(this.wheelieTimer / 0.5) * WHEELIE_TIME_BONUS * durationMult;

                // Speed-dependent scoring multiplier
                const speedMult = 1 + (bike.vx / 1000);

                // Wheelie name progression based on duration
                let wheelieName;
                if (this.wheelieTimer >= 7) {
                    wheelieName = 'LEGENDARY WHEELIE';
                } else if (this.wheelieTimer >= 4) {
                    wheelieName = 'MEGA WHEELIE';
                } else if (this.wheelieTimer >= 2) {
                    wheelieName = 'LONG WHEELIE';
                } else {
                    wheelieName = 'WHEELIE';
                }

                const totalPoints = Math.floor((WHEELIE_BASE_POINTS + bonus) * speedMult);
                this.awardTrick(wheelieName, totalPoints);
            }
            this.wheelieTimer = 0;
        }

        // Stoppie detection (on ground, hard braking at speed)
        if (bike.onGround && bike.angle < STOPPIE_ANGLE_MIN && bike.angle > STOPPIE_ANGLE_MAX
            && bike.vx > STOPPIE_MIN_SPEED && input.isHeld('KeyA')) {
            this.stoppieTimer += dt;
            this.stoppieActive = true;
        } else {
            if (this.stoppieTimer >= STOPPIE_MIN_TIME) {
                const bonus = Math.floor(this.stoppieTimer / 0.5) * STOPPIE_TIME_BONUS;
                this.awardTrick('STOPPIE', STOPPIE_BASE_POINTS + bonus);
            }
            this.stoppieTimer = 0;
            this.stoppieActive = false;
        }

        // Air tricks (flips)
        if (!bike.onGround) {
            this.wasInAir = true;

            // Track total rotation for flips
            this.totalRotation += bike.angularVelocity * dt;

            // Check for complete flips
            const fullFlips = Math.floor(Math.abs(this.totalRotation) / (Math.PI * 2));
            if (fullFlips > this.awardedFlips) {
                const direction = this.totalRotation > 0 ? 'BACKFLIP' : 'FRONTFLIP';
                let points;
                if (fullFlips >= 3) {
                    points = POINTS.TRIPLE_BACKFLIP;
                } else if (fullFlips >= 2) {
                    points = POINTS.DOUBLE_BACKFLIP;
                } else {
                    points = POINTS.BACKFLIP;
                }
                const trickName = fullFlips >= 2 ? `${fullFlips}x ${direction}` : direction;
                this.awardTrick(trickName, points);
                this.awardedFlips = fullFlips;
            }
        }

        // Combo tricks (keys 1-9) — toggle on/off, work in air AND on ground
        const comboTricks = {
            'Digit1': { name: 'NO HANDER', points: POINTS.NO_HANDER },
            'Digit2': { name: 'TAILWHIP', points: POINTS.TAILWHIP },
            'Digit3': { name: 'SUPERMAN', points: POINTS.SUPERMAN },
            'Digit4': { name: 'NAC-NAC', points: POINTS.NACK_NAC },
            'Digit5': { name: 'CAN-CAN', points: POINTS.CAN_CAN },
            'Digit6': { name: 'KISS OF DEATH', points: POINTS.KISS_OF_DEATH },
            'Digit7': { name: 'HEEL CLICKER', points: POINTS.HEEL_CLICKER },
            'Digit8': { name: 'LAZY BOY', points: POINTS.LAZY_BOY },
            'Digit9': { name: 'INDIAN AIR', points: POINTS.INDIAN_AIR },
        };

        for (const [key, trick] of Object.entries(comboTricks)) {
            if (input.wasPressed(key)) {
                if (this.trickActive && this.trickActiveKey === key) {
                    // Same key pressed again — deactivate and award points
                    this.awardTrick(this.trickActive.name, this.trickActive.points);
                    bike.activeTrick = null;
                    this.trickActive = null;
                    this.trickActiveKey = null;
                } else {
                    // New trick or switching tricks — activate this one
                    this.trickActive = trick;
                    this.trickActiveKey = key;
                    bike.activeTrick = trick.name;
                    // Play trick activation whoosh
                    if (typeof sound !== 'undefined') sound.playTrickActivate();
                }
                break;
            }
        }

        // Wheel spin visual
        if (bike.vx > 0) {
            bike.wheelRotation += (bike.vx / WHEEL_RADIUS) * dt;
        }
    }

    onLanding(result, bike) {
        if (result === 'clean') {
            // Bank pending score
            if (this.comboTricks.length > 0) {
                this.comboTimer = COMBO_WINDOW;
            }
            this.totalRotation = 0;
            this.awardedFlips = 0;
            this.wasInAir = false;
            // Don't cancel active trick — tricks work on ground too
            return this.pendingScore;
        }
        return 0;
    }

    onCrash(bike) {
        const lost = this.pendingScore;
        this.pendingScore = 0;
        this.comboTricks = [];
        this.comboMultiplier = 1;
        this.comboTimer = 0;
        this.totalRotation = 0;
        this.awardedFlips = 0;
        this.wasInAir = false;
        this.wheelieTimer = 0;
        this.stoppieTimer = 0;
        this.stoppieActive = false;
        this.trickActive = null;
        this.trickActiveKey = null;
        if (bike) bike.activeTrick = null;
        return lost;
    }

    awardTrick(name, points) {
        this.comboTricks.push(name);
        this.comboMultiplier = Math.min(this.comboTricks.length, MAX_COMBO_MULTIPLIER);
        const earned = points * this.comboMultiplier;
        this.pendingScore += earned;
        this.comboTimer = COMBO_WINDOW;

        this.trickPopups.push({
            text: name + (this.comboMultiplier > 1 ? ` x${this.comboMultiplier}` : ''),
            points: earned,
            y: CANVAS_HEIGHT * 0.35,
            timer: 1.8,
            maxTimer: 1.8,
        });
    }

    endCombo() {
        // Play combo complete sound if there was a meaningful combo
        if (this.pendingScore > 0 && this.comboMultiplier > 1 && typeof sound !== 'undefined') {
            sound.playComboComplete(this.comboMultiplier);
        }
        this.comboTricks = [];
        this.comboMultiplier = 1;
        this.pendingScore = 0;
    }
}
