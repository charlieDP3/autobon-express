function updatePhysics(bike, input, dt) {
    const cfg = bike.config;
    const bikeMaxSpeed = cfg.maxSpeed;
    const bikeAccelLow = cfg.accelLow;
    const bikeAccelHigh = cfg.accelHigh;
    const weightFactor = cfg.weight;

    // --- Realistic motorcycle acceleration with power curve and drag ---
    if (input.isHeld('KeyD')) {
        if (bikeMaxSpeed === Infinity) {
            // Rocket bikes: constant strong pull
            bike.vx += bikeAccelLow * dt;
        } else {
            const speedRatio = Math.max(0, bike.vx / bikeMaxSpeed);

            // Power curve: peak torque in low-mid range, drops off at high RPM
            // Simulates gear ratios — strong pull 0-40%, tapering through mid, weak at top
            let powerMult;
            if (speedRatio < 0.15) {
                // Launch / 1st gear — traction limited, builds quickly
                powerMult = 0.7 + speedRatio * 2.0;
            } else if (speedRatio < 0.4) {
                // Power band — peak acceleration
                powerMult = 1.0;
            } else if (speedRatio < 0.7) {
                // Mid gears — gradual falloff
                const t = (speedRatio - 0.4) / 0.3;
                powerMult = 1.0 - t * 0.45;
            } else {
                // Top gears — significant falloff, fighting drag
                const t = (speedRatio - 0.7) / 0.3;
                powerMult = 0.55 - t * 0.45;
            }

            const baseAccel = bikeAccelLow + (bikeAccelHigh - bikeAccelLow) * speedRatio;
            bike.vx += baseAccel * powerMult * dt;

            // Aerodynamic drag — quadratic, naturally limits top speed
            // Coefficient tuned so drag equals thrust at maxSpeed (powerMult=0.1 at top)
            const dragCoeff = bikeAccelHigh / (bikeMaxSpeed * bikeMaxSpeed) * 0.09;
            const drag = dragCoeff * bike.vx * bike.vx;
            bike.vx -= drag * dt;

            if (bike.vx > bikeMaxSpeed * 1.02) bike.vx = bikeMaxSpeed * 1.02;
        }
    } else if (input.isHeld('KeyA')) {
        const brakeForce = cfg.brakeForce || BRAKE;
        if (bike.vx > 0) {
            // Progressive braking — harder bite at speed
            const brakeMult = Math.min(1.5, 0.8 + bike.vx / 1500);
            bike.vx -= brakeForce * brakeMult * dt;
            if (bike.vx < 0) bike.vx = 0;
        } else {
            bike.vx -= REVERSE_ACCEL * dt;
            if (bike.vx < -REVERSE_MAX_SPEED) bike.vx = -REVERSE_MAX_SPEED;
        }
    } else {
        // Engine braking + rolling resistance
        if (bike.vx > 0) {
            // Engine braking (compression) — stronger at higher RPM
            const engineBrake = ENGINE_BRAKE * (0.5 + 0.5 * Math.min(1, bike.vx / 800));
            bike.vx *= (1 - engineBrake * dt);

            // Rolling resistance (constant small force)
            bike.vx -= 15 * dt;
            if (bike.vx < 0) bike.vx = 0;
        } else if (bike.vx < 0) {
            bike.vx *= (1 - 2.0 * dt);
            if (bike.vx > -1) bike.vx = 0;
        }
    }

    // Jump (cars cannot jump)
    if (input.wasPressed('Space') && bike.onGround && bike.canJump !== false) {
        const jumpMult = cfg.jumpMultiplier || 1.0;
        bike.worldY = 1;
        bike.vy = JUMP_FORCE * jumpMult;
        bike.onGround = false;
    }

    // Rotation — lighter bikes spin faster (cars stay flat)
    const airRotSpeed = AIR_ROTATION_SPEED / weightFactor;
    if (bike.canTrick === false) {
        bike.angle = 0;
        bike.angularVelocity = 0;
    } else if (bike.onGround) {
        if (input.isHeld('KeyW')) {
            bike.angle += GROUND_ROTATION_SPEED * dt;
            if (bike.angle > GROUND_ANGLE_LIMIT) bike.angle = GROUND_ANGLE_LIMIT;
        } else if (input.isHeld('KeyS')) {
            bike.angle -= GROUND_ROTATION_SPEED * dt;
            if (bike.angle < -0.5) bike.angle = -0.5;
        } else {
            bike.angle *= (1 - 8 * dt);
        }
        bike.angularVelocity = 0;
    } else {
        if (input.isHeld('KeyW')) {
            bike.angularVelocity += airRotSpeed * dt;
        }
        if (input.isHeld('KeyS')) {
            bike.angularVelocity -= airRotSpeed * dt;
        }
        bike.angle += bike.angularVelocity * dt;
    }

    // Gravity
    if (!bike.onGround) {
        bike.vy -= GRAVITY * dt;
    }

    // Position integration
    bike.x += bike.vx * dt;
    bike.worldY += bike.vy * dt;

    // Ground collision
    const wasInAir = !bike.onGround;
    if (bike.worldY <= GROUND_Y && bike.vy <= 0) {
        bike.worldY = GROUND_Y;
        bike.vy = 0;
        bike.onGround = true;

        if (wasInAir) {
            return checkLanding(bike);
        }
    }

    return null;
}

function checkLanding(bike) {
    let angle = bike.angle % (Math.PI * 2);
    if (angle > Math.PI) angle -= Math.PI * 2;
    if (angle < -Math.PI) angle += Math.PI * 2;

    if (Math.abs(angle) > CRASH_ANGLE_THRESHOLD) {
        return 'crash';
    }

    bike.angle *= 0.3;
    bike.angularVelocity = 0;
    return 'clean';
}
