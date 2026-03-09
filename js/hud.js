class HUD {
    constructor() {
        this.messages = [];
    }

    showMessage(text, color, duration) {
        this.messages.push({
            text: text,
            color: color || '#FFFFFF',
            timer: duration || 2.0,
            maxTimer: duration || 2.0,
        });
    }

    update(dt) {
        for (let i = this.messages.length - 1; i >= 0; i--) {
            this.messages[i].timer -= dt;
            if (this.messages[i].timer <= 0) {
                this.messages.splice(i, 1);
            }
        }
    }

    draw(ctx, game) {
        // Score (top-left)
        ctx.font = 'bold 28px "Segoe UI", Arial, sans-serif';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 4;
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeText(`Score: ${game.score}`, 20, 40);
        ctx.fillText(`Score: ${game.score}`, 20, 40);

        // Bike name + map label (top-right)
        const cfg = game.bikeConfig;
        const vehicleColor = cfg.frameColor || cfg.bodyColor || '#FFFFFF';
        const mapLabels = { street: 'STREET', ramppark: 'RAMP PARK', freeride: game.isCar ? 'FREE DRIVE' : 'FREE RIDE', highway: 'HIGHWAY', megaramps: 'MEGA RAMPS', skatepark: 'SKATE PARK', zombie: 'ZOMBIE APOCALYPSE', cyborg: 'CYBORG INVASION', desert: 'DESERT', mountain: 'MOUNTAIN', offroad: 'OFF ROAD', city: 'CITY', forest: 'FOREST', beach: 'BEACH', arctic: 'ARCTIC', junkyard: 'JUNKYARD', volcano: 'VOLCANO', rooftop: 'ROOFTOP', swamp: 'SWAMP', space: 'SPACE', neon: 'NEON CITY', loopdeloop: 'LOOP DE LOOP' };
        const mapColors = { street: '#FF6644', ramppark: '#66CC33', freeride: '#33AAFF', highway: '#FFAA33', megaramps: '#FF44AA', skatepark: '#FF8800', zombie: '#AA0000', cyborg: '#00CCFF', desert: '#DDAA44', mountain: '#888888', offroad: '#AA7733', city: '#AABBCC', forest: '#228822', beach: '#FFCC44', arctic: '#88CCFF', junkyard: '#887744', volcano: '#FF4400', rooftop: '#AAAAAA', swamp: '#4A6A2A', space: '#3344AA', neon: '#FF00FF', loopdeloop: '#AA44FF' };
        const infoText = `${cfg.name} | ${mapLabels[game.mapMode]}`;
        ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = vehicleColor;
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 3;
        const infoWidth = ctx.measureText(infoText).width;
        ctx.strokeText(infoText, CANVAS_WIDTH - infoWidth - 20, 20);
        ctx.fillText(infoText, CANVAS_WIDTH - infoWidth - 20, 20);

        // High score (top-right, below info)
        const hs = game.highScore;
        ctx.font = 'bold 18px "Segoe UI", Arial, sans-serif';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 3;
        ctx.fillStyle = '#CCCCCC';
        const hsText = `Best: ${hs}`;
        const hsWidth = ctx.measureText(hsText).width;
        ctx.strokeText(hsText, CANVAS_WIDTH - hsWidth - 20, 42);
        ctx.fillText(hsText, CANVAS_WIDTH - hsWidth - 20, 42);

        // Speed (MPH) + gear indicator — scales to bike's top speed
        const isReversing = game.bike.vx < 0;
        const mph = Math.round(Math.abs(game.bike.vx) / 8);
        const isInfinite = cfg.maxSpeed === Infinity;
        const topMph = isInfinite ? Infinity : Math.round(cfg.maxSpeed / 8);
        const speedPct = isInfinite ? Math.min(mph / 300, 1) : mph / topMph;
        const gear = isReversing ? 'R'
            : isInfinite
            ? (mph < 30 ? 1 : mph < 75 ? 2 : mph < 130 ? 3 : mph < 200 ? 4 : mph < 300 ? 5 : 6)
            : (speedPct < 0.1 ? 1 : speedPct < 0.25 ? 2 : speedPct < 0.45 ? 3 : speedPct < 0.65 ? 4 : speedPct < 0.85 ? 5 : 6);
        const speedColor = isReversing ? '#FF8844' : speedPct > 0.85 ? '#FF4444' : speedPct > 0.55 ? '#FFAA00' : '#AAAAAA';
        ctx.font = 'bold 16px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = speedColor;
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 3;
        const speedLabel = isReversing ? `${mph} MPH REV` : `${mph} MPH`;
        ctx.strokeText(speedLabel, 20, 65);
        ctx.fillText(speedLabel, 20, 65);
        const gearX = isReversing ? 150 : 110;
        ctx.font = '14px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = isReversing ? '#FF8844' : vehicleColor;
        ctx.strokeText(`GEAR ${gear}`, gearX, 65);
        ctx.fillText(`GEAR ${gear}`, gearX, 65);

        // Distance (below speed)
        const distMiles = (game.distance / 5000).toFixed(2);
        ctx.font = '13px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#888888';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;
        ctx.strokeText(`${distMiles} mi`, 20, 82);
        ctx.fillText(`${distMiles} mi`, 20, 82);

        // Weather indicator
        if (game.weather && game.weather !== 'clear') {
            const weatherLabels = { rain: 'RAIN', snow: 'SNOW', fog: 'FOG', storm: 'STORM', sandstorm: 'SANDSTORM' };
            const weatherColors = { rain: '#6688CC', snow: '#CCDDFF', fog: '#AAAAAA', storm: '#FFFF00', sandstorm: '#DDAA44' };
            ctx.font = '12px "Segoe UI", Arial, sans-serif';
            ctx.fillStyle = weatherColors[game.weather] || '#FFFFFF';
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 2;
            const wLabel = weatherLabels[game.weather] || game.weather.toUpperCase();
            const wlWidth = ctx.measureText(wLabel).width;
            ctx.strokeText(wLabel, CANVAS_WIDTH - wlWidth - 20, 50);
            ctx.fillText(wLabel, CANVAS_WIDTH - wlWidth - 20, 50);
        }

        // Dynamic left-column indicators (stacked, no overlap)
        let nextY = 96;

        // Zombie/Cyborg mode: gun + ammo + kills + round
        if ((game.mapMode === 'zombie' || game.mapMode === 'cyborg') && game.gunSystem) {
            const gun = game.gunSystem.config;
            ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
            ctx.fillStyle = gun.color;
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 3;
            const ammoText = game.gunSystem.ammo === Infinity
                ? `${gun.name} | INF`
                : `${gun.name} | ${game.gunSystem.ammo}`;
            ctx.strokeText(ammoText, 20, nextY);
            ctx.fillText(ammoText, 20, nextY);
            nextY += 16;

            ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
            ctx.fillStyle = '#FF4444';
            const killText = `Kills: ${game.killCount}`;
            ctx.strokeText(killText, 20, nextY);
            ctx.fillText(killText, 20, nextY);
            nextY += 16;

            // Round display
            if (game.zombieSystem && game.zombieSystem.round) {
                ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
                const roundColor = game.zombieSystem.bossActive ? '#FF2222' : '#FFAA00';
                ctx.fillStyle = roundColor;
                const roundText = game.zombieSystem.bossActive
                    ? `ROUND ${game.zombieSystem.round} - BOSS!`
                    : `Round ${game.zombieSystem.round}`;
                ctx.strokeText(roundText, 20, nextY);
                ctx.fillText(roundText, 20, nextY);
                nextY += 16;

                // Round transition countdown
                if (game.zombieSystem.roundTransition > 0) {
                    ctx.font = 'bold 18px "Segoe UI", Arial, sans-serif';
                    ctx.fillStyle = '#FFFFFF';
                    const transText = `Next round in ${Math.ceil(game.zombieSystem.roundTransition)}...`;
                    const tw = ctx.measureText(transText).width;
                    ctx.strokeText(transText, (CANVAS_WIDTH - tw) / 2, CANVAS_HEIGHT / 2 - 20);
                    ctx.fillText(transText, (CANVAS_WIDTH - tw) / 2, CANVAS_HEIGHT / 2 - 20);
                }
            }
            // Health bar
            if (game.bike.maxHealth > 0) {
                const hpBarW = 100;
                const hpBarH = 8;
                const hpPct = game.bike.health / game.bike.maxHealth;
                const hpColor = hpPct > 0.6 ? '#44FF44' : hpPct > 0.3 ? '#FFAA00' : '#FF2222';
                ctx.fillStyle = '#222222';
                ctx.fillRect(20, nextY, hpBarW, hpBarH);
                ctx.fillStyle = hpColor;
                ctx.fillRect(20, nextY, hpBarW * hpPct, hpBarH);
                ctx.strokeStyle = '#666666';
                ctx.lineWidth = 1;
                ctx.strokeRect(20, nextY, hpBarW, hpBarH);
                ctx.font = '10px "Segoe UI", Arial, sans-serif';
                ctx.fillStyle = '#FFFFFF';
                ctx.fillText(`HP ${game.bike.health}/${game.bike.maxHealth}`, hpBarW + 25, nextY + 8);
                nextY += 14;
            }

            nextY += 2;
        }

        if (game.trickSystem.pendingScore > 0) {
            ctx.font = 'bold 22px "Segoe UI", Arial, sans-serif';
            ctx.fillStyle = '#FFD700';
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 3;
            const pendText = `+${game.trickSystem.pendingScore}`;
            ctx.strokeText(pendText, 20, nextY);
            ctx.fillText(pendText, 20, nextY);
            nextY += 22;
        }

        if (!game.bike.onGround && game.bike.worldY > 30) {
            const airFt = Math.round(game.bike.worldY / 3);
            ctx.font = 'bold 16px "Segoe UI", Arial, sans-serif';
            ctx.fillStyle = '#66CCFF';
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 3;
            const airText = `${airFt} ft`;
            ctx.strokeText(airText, 20, nextY);
            ctx.fillText(airText, 20, nextY);
            nextY += 18;
        }

        if (game.camera.zoomIndex !== 0) {
            const zoomName = game.camera.zoomNames[game.camera.zoomIndex];
            ctx.font = '12px "Segoe UI", Arial, sans-serif';
            ctx.fillStyle = '#66CCFF';
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 2;
            const zoomText = `${zoomName} ${game.camera.zoomLevels[game.camera.zoomIndex]}x`;
            ctx.strokeText(zoomText, 20, nextY);
            ctx.fillText(zoomText, 20, nextY);
            nextY += 16;
        }

        // Car ability indicator (bottom-left)
        if (game.isCar && game.bike.config && game.bike.config.abilityName) {
            const abilityReady = game.bike.abilityCooldown <= 0;
            ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 3;
            if (abilityReady) {
                ctx.fillStyle = '#44FF44';
                const aText = `[Q] ${game.bike.config.abilityName} - READY`;
                ctx.strokeText(aText, 20, CANVAS_HEIGHT - 20);
                ctx.fillText(aText, 20, CANVAS_HEIGHT - 20);
            } else {
                ctx.fillStyle = '#888888';
                const cd = Math.ceil(game.bike.abilityCooldown * 10) / 10;
                const aText = `[Q] ${game.bike.config.abilityName} - ${cd.toFixed(1)}s`;
                ctx.strokeText(aText, 20, CANVAS_HEIGHT - 20);
                ctx.fillText(aText, 20, CANVAS_HEIGHT - 20);
            }
        }

        // Combo multiplier (center screen)
        if (game.trickSystem.comboMultiplier > 1) {
            ctx.font = 'bold 32px "Segoe UI", Arial, sans-serif';
            ctx.fillStyle = '#FFD700';
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 4;
            const comboText = `${game.trickSystem.comboMultiplier}x COMBO`;
            const comboWidth = ctx.measureText(comboText).width;
            const cx = (CANVAS_WIDTH - comboWidth) / 2;
            ctx.strokeText(comboText, cx, 45);
            ctx.fillText(comboText, cx, 45);
        }

        // Wheelie indicator
        if (game.trickSystem.wheelieTimer > 0.2) {
            ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
            ctx.fillStyle = '#FF6600';
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 3;
            const wheelieTime = game.trickSystem.wheelieTimer.toFixed(1);
            const wText = `WHEELIE ${wheelieTime}s`;
            const wWidth = ctx.measureText(wText).width;
            ctx.strokeText(wText, (CANVAS_WIDTH - wWidth) / 2, 80);
            ctx.fillText(wText, (CANVAS_WIDTH - wWidth) / 2, 80);
        }

        // Stoppie indicator
        if (game.trickSystem.stoppieTimer > 0.2) {
            ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
            ctx.fillStyle = '#FF00FF';
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 3;
            const stoppieTime = game.trickSystem.stoppieTimer.toFixed(1);
            const sText = `STOPPIE ${stoppieTime}s`;
            const sWidth = ctx.measureText(sText).width;
            ctx.strokeText(sText, (CANVAS_WIDTH - sWidth) / 2, 100);
            ctx.fillText(sText, (CANVAS_WIDTH - sWidth) / 2, 100);
        }

        // Boss health bar (top center, large)
        if (game.zombieSystem && game.zombieSystem.bossActive && game.zombieSystem.activeBoss) {
            this.drawBossHealthBar(ctx, game.zombieSystem.activeBoss, game.mapMode === 'cyborg');
        }

        // Trick popups
        this.drawTrickPopups(ctx, game.trickSystem.trickPopups);

        // Center messages (crash, etc.)
        this.drawMessages(ctx);

        // Crash overlay
        if (game.state === 'crashed') {
            this.drawCrashOverlay(ctx, game);
        }
    }

    drawTrickPopups(ctx, popups) {
        for (const popup of popups) {
            const alpha = Math.min(1, popup.timer / (popup.maxTimer * 0.3));
            const scale = 1 + (1 - popup.timer / popup.maxTimer) * 0.3;

            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(CANVAS_WIDTH / 2, popup.y);
            ctx.scale(scale, scale);

            ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
            ctx.fillStyle = '#FFFF00';
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 4;
            ctx.textAlign = 'center';

            ctx.strokeText(popup.text, 0, 0);
            ctx.fillText(popup.text, 0, 0);

            // Points under the trick name
            ctx.font = 'bold 18px "Segoe UI", Arial, sans-serif';
            ctx.fillStyle = '#FFD700';
            ctx.strokeText(`+${popup.points}`, 0, 24);
            ctx.fillText(`+${popup.points}`, 0, 24);

            ctx.textAlign = 'left';
            ctx.restore();
        }
    }

    drawMessages(ctx) {
        let y = CANVAS_HEIGHT / 2;
        for (const msg of this.messages) {
            const alpha = Math.min(1, msg.timer / (msg.maxTimer * 0.3));
            ctx.globalAlpha = alpha;
            ctx.font = 'bold 40px "Segoe UI", Arial, sans-serif';
            ctx.fillStyle = msg.color;
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 5;
            ctx.textAlign = 'center';
            ctx.strokeText(msg.text, CANVAS_WIDTH / 2, y);
            ctx.fillText(msg.text, CANVAS_WIDTH / 2, y);
            ctx.textAlign = 'left';
            ctx.globalAlpha = 1;
            y += 50;
        }
    }

    drawBossHealthBar(ctx, boss, isCyborg) {
        const bt = boss.bossType || {};
        const barW = 300;
        const barH = 16;
        const barX = (CANVAS_WIDTH - barW) / 2;
        const barY = CANVAS_HEIGHT - 45;
        const hpPct = Math.max(0, boss.hp / boss.maxHp);
        const crownCol = bt.crownColor || (isCyborg ? '#00FFFF' : '#FF4444');
        const bossName = bt.name || 'BOSS';
        const abilityLabel = bt.desc || '';

        // Background bar
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.fillRect(barX - 4, barY - 4, barW + 8, barH + 8);

        // HP bar track
        ctx.fillStyle = '#222222';
        ctx.fillRect(barX, barY, barW, barH);

        // HP bar fill
        const hpColor = hpPct > 0.5 ? crownCol : hpPct > 0.25 ? '#FFAA00' : '#FF2222';
        ctx.fillStyle = hpColor;
        ctx.fillRect(barX, barY, barW * hpPct, barH);

        // HP bar segments (notches every 10%)
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.lineWidth = 1;
        for (let i = 1; i < 10; i++) {
            const nx = barX + (barW * i / 10);
            ctx.beginPath();
            ctx.moveTo(nx, barY);
            ctx.lineTo(nx, barY + barH);
            ctx.stroke();
        }

        // Border
        ctx.strokeStyle = crownCol;
        ctx.lineWidth = 2;
        ctx.strokeRect(barX, barY, barW, barH);

        // Boss name (above bar)
        ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = crownCol;
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 3;
        ctx.textAlign = 'center';
        ctx.strokeText(bossName, CANVAS_WIDTH / 2, barY - 8);
        ctx.fillText(bossName, CANVAS_WIDTH / 2, barY - 8);

        // Ability label (below bar)
        if (abilityLabel) {
            ctx.font = '11px "Segoe UI", Arial, sans-serif';
            ctx.fillStyle = '#AAAAAA';
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 2;
            ctx.strokeText(abilityLabel, CANVAS_WIDTH / 2, barY + barH + 14);
            ctx.fillText(abilityLabel, CANVAS_WIDTH / 2, barY + barH + 14);
        }

        // HP text (centered on bar)
        ctx.font = 'bold 11px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;
        const hpText = `${boss.hp} / ${boss.maxHp}`;
        ctx.strokeText(hpText, CANVAS_WIDTH / 2, barY + barH - 3);
        ctx.fillText(hpText, CANVAS_WIDTH / 2, barY + barH - 3);
        ctx.textAlign = 'left';
    }

    drawCrashOverlay(ctx, game) {
        // Red flash
        const flashAlpha = Math.min(0.3, game.crashTimer * 0.5);
        ctx.fillStyle = `rgba(255, 0, 0, ${flashAlpha})`;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // Restart prompt
        if (game.crashTimer < CRASH_RESTART_DELAY - 0.5) {
            ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
            ctx.fillStyle = '#FFFFFF';
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 3;
            ctx.textAlign = 'center';
            ctx.strokeText('Press R to restart', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 40);
            ctx.fillText('Press R to restart', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 40);
            ctx.textAlign = 'left';
        }
    }
}
